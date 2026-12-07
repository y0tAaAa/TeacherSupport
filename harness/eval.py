"""Eval set runner. Cases live in evals/tasks.jsonl and must be real tasks.

    python -m harness.eval run                                  # models from harness.config.json
    python -m harness.eval run --provider scaleway --model qwen3.6-35b-a3b
    python -m harness.eval run --cases evals/tasks.jsonl --limit 5
    python -m harness.eval promote gen_20261207..._ab12cd34      # logged real request -> eval case
    python -m harness.eval list

Each run writes evals/results/<timestamp>_<provider>_<model>.jsonl and prints a
pass-rate table, so two models or two prompt versions can be compared on the
same cases instead of by eye. Eval calls bypass the budgets but are not logged
as training data.
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from . import logstore
from .config import ROOT, resolve_task
from .llm import LLMError, chat
from .service import Harness, _plan_text, lesson_messages, load_system_prompt, prompt_version
from .validators import lesson_checks, parse_json_output

EVAL_DIR = ROOT / "evals"
DEFAULT_CASES = EVAL_DIR / "tasks.jsonl"
RESULTS_DIR = EVAL_DIR / "results"


def load_cases(path: Path) -> list[dict]:
    if not path.exists():
        return []
    cases = []
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = line.strip()
        if not line or line.startswith("//"):
            continue
        try:
            case = json.loads(line)
        except json.JSONDecodeError as exc:
            sys.exit(f"{path}:{n}: invalid JSON ({exc})")
        if case.get("task", "lesson_plan") != "lesson_plan":
            print(f"skip {case.get('id')}: only lesson_plan cases are scored for now")
            continue
        cases.append(case)
    return cases


def score_case(case: dict, output: dict | None, raw: str) -> dict:
    lesson = (case.get("input") or {}).get("lesson") or {}
    expect = case.get("expect") or {}
    checks = lesson_checks(
        output,
        subject=expect.get("subject", lesson.get("subject")),
        duration=expect.get("duration", lesson.get("duration")),
        readiness=expect.get("readiness"),
    )
    text = raw.lower()
    for phrase in expect.get("must_mention", []):
        checks[f"mentions:{phrase}"] = None if phrase.lower() in text else "missing"
    for phrase in expect.get("must_not_mention", []):
        checks[f"avoids:{phrase}"] = None if phrase.lower() not in text else "present"
    reference = case.get("reference") or {}
    similarity = None
    if reference.get("blocks") and output:
        similarity = round(difflib.SequenceMatcher(None, _plan_text(output.get("blocks")), _plan_text(reference["blocks"])).ratio(), 4)
    return {"checks": checks, "passed": all(v is None for v in checks.values()), "reference_similarity": similarity}


def cmd_run(args) -> None:
    cases = load_cases(args.cases)
    if args.limit:
        cases = cases[: args.limit]
    if not cases:
        print(f"No cases in {args.cases}. Add real tasks (see evals/README.md) or promote logged requests:")
        print("  python -m harness.eval promote <generation_id>")
        return
    harness = Harness()
    target = resolve_task(harness.config, "lesson_plan", provider=args.provider, model=args.model)
    system_prompt = load_system_prompt()
    pv = prompt_version(system_prompt)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S")
    safe_model = re.sub(r"[^A-Za-z0-9._-]+", "-", target.model)
    out_path = RESULTS_DIR / f"{stamp}_{target.provider}_{safe_model}.jsonl"
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    failures: Counter = Counter()
    passed = tokens = latency = 0
    sims = []
    with open(out_path, "w", encoding="utf-8") as fh:
        for case in cases:
            messages = lesson_messages(case["input"], system_prompt)
            try:
                result = chat(target, messages)
                raw, usage, lat = result.content, result.usage, result.latency_ms
            except LLMError as exc:
                raw, usage, lat = "", {}, 0
                print(f"  {case['id']}: provider error {exc}")
            output = parse_json_output(raw)
            scored = score_case(case, output, raw)
            passed += scored["passed"]
            tokens += int(usage.get("total_tokens", 0) or 0)
            latency += lat
            if scored["reference_similarity"] is not None:
                sims.append(scored["reference_similarity"])
            for name, reason in scored["checks"].items():
                if reason is not None:
                    failures[name.split(":")[0]] += 1
            mark = "PASS" if scored["passed"] else "FAIL"
            print(f"  {mark} {case['id']}" + ("" if scored["passed"] else f"  {[k for k, v in scored['checks'].items() if v]}"))
            fh.write(json.dumps({
                "case_id": case["id"], "provider": target.provider, "model": target.model,
                "prompt_version": pv, "output_raw": raw, "usage": usage, "latency_ms": lat, **scored,
            }, ensure_ascii=False) + "\n")

    n = len(cases)
    print()
    print(f"model           {target.provider}/{target.model}  (prompt {pv})")
    print(f"pass rate       {passed}/{n} = {passed / n:.0%}")
    if sims:
        print(f"ref similarity  {sum(sims) / len(sims):.2f} avg over {len(sims)} cases with a teacher reference")
    print(f"tokens          {tokens} total, {tokens // n} per case")
    print(f"latency         {latency // n} ms per case")
    if failures:
        print("failing checks  " + ", ".join(f"{k}={v}" for k, v in failures.most_common()))
    print(f"results         {out_path.relative_to(ROOT)}")


def cmd_promote(args) -> None:
    harness = Harness()
    generation = logstore.find_generation(harness.log_dir, args.generation_id)
    if not generation or generation.get("task") != "lesson_plan":
        sys.exit(f"no lesson_plan generation {args.generation_id} in {harness.log_dir}")
    user_msg = next(m for m in generation["messages"] if m["role"] == "user")
    payload = json.loads(user_msg["content"])
    corrections = [c for c in logstore.read_all(harness.log_dir, logstore.CORRECTIONS) if c["generation_id"] == args.generation_id]
    lesson = payload.get("lesson") or {}
    case = {
        "id": args.id or f"case-{args.generation_id[-8:]}",
        "task": "lesson_plan",
        "source": f"pilot log {args.generation_id}",
        "input": payload,
        "expect": {"subject": lesson.get("subject"), "duration": lesson.get("duration")},
        "reference": corrections[-1]["final_output"] if corrections else None,
        "notes": args.notes or "",
    }
    existing = {c.get("id") for c in load_cases(args.cases)}
    if case["id"] in existing:
        sys.exit(f"case {case['id']} already exists in {args.cases}")
    args.cases.parent.mkdir(parents=True, exist_ok=True)
    with open(args.cases, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(case, ensure_ascii=False) + "\n")
    print(f"added {case['id']} to {args.cases} (reference: {'teacher-corrected plan' if case['reference'] else 'none yet'})")


def cmd_list(args) -> None:
    cases = load_cases(args.cases)
    by_subject = Counter((c.get("input", {}).get("lesson") or {}).get("subject", "?") for c in cases)
    with_ref = sum(1 for c in cases if (c.get("reference") or {}).get("blocks"))
    print(f"{len(cases)} cases in {args.cases} ({with_ref} with a teacher reference); by subject: {dict(by_subject)}")
    if len(cases) < 30:
        print(f"target is 30-50 real tasks, {30 - len(cases)} to go")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--cases", type=Path, default=DEFAULT_CASES)
    sub = parser.add_subparsers(dest="cmd", required=True)
    run = sub.add_parser("run")
    run.add_argument("--provider")
    run.add_argument("--model")
    run.add_argument("--limit", type=int)
    run.set_defaults(func=cmd_run)
    promote = sub.add_parser("promote")
    promote.add_argument("generation_id")
    promote.add_argument("--id")
    promote.add_argument("--notes")
    promote.set_defaults(func=cmd_promote)
    sub.add_parser("list").set_defaults(func=cmd_list)
    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
