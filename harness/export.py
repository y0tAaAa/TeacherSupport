"""Turn harness logs into fine-tuning datasets.

    python -m harness.export                 # writes into datasets/
    python -m harness.export --min-score 6   # only sessions the teacher scored >= 6
    python -m harness.export --drop-system   # train the methodology in, not prompt it

sft_lesson_plans.jsonl          chat-format SFT: the assistant turn is the plan the
                                teacher kept (model output with the teacher's blocks)
preference_lesson_plans.jsonl   prompt / chosen (teacher) / rejected (model), only
                                for plans the teacher actually edited; TRL DPO format
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from . import logstore
from .config import ROOT
from .service import Harness


def teacher_target(generation: dict, correction: dict) -> dict:
    target = dict(generation.get("output_parsed") or {})
    final = correction.get("final_output") or {}
    for key, value in final.items():
        target[key] = value
    return target


def build(log_dir: Path, *, min_score: float | None = None, drop_system: bool = False) -> tuple[list, list]:
    generations = {g["id"]: g for g in logstore.read_all(log_dir, logstore.GENERATIONS)}
    latest: dict[str, dict] = {}
    for correction in logstore.read_all(log_dir, logstore.CORRECTIONS):
        latest[correction["generation_id"]] = correction  # last save wins

    sft, prefs = [], []
    for gen_id, correction in latest.items():
        generation = generations.get(gen_id)
        if not generation or generation.get("task") != "lesson_plan" or generation.get("error"):
            continue
        score = (correction.get("signals") or {}).get("sessionScore")
        if min_score is not None and (score is None or float(score) < min_score):
            continue
        prompt = [m for m in generation["messages"] if not (drop_system and m.get("role") == "system")]
        chosen = json.dumps(teacher_target(generation, correction), ensure_ascii=False)
        meta = {
            "generation_id": gen_id,
            "correction_id": correction["id"],
            "model": generation.get("model"),
            "prompt_version": generation.get("prompt_version"),
            "edited": correction.get("edited"),
            "similarity": correction.get("similarity"),
            "session_score": score,
        }
        sft.append({"messages": prompt + [{"role": "assistant", "content": chosen}], "meta": meta})
        if correction.get("edited") and generation.get("output_raw"):
            prefs.append({
                "prompt": prompt,
                "chosen": [{"role": "assistant", "content": chosen}],
                "rejected": [{"role": "assistant", "content": generation["output_raw"]}],
                "meta": meta,
            })
    return sft, prefs


def write_jsonl(path: Path, rows: list) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        for row in rows:
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--out-dir", type=Path, default=ROOT / "datasets")
    parser.add_argument("--min-score", type=float, default=None)
    parser.add_argument("--drop-system", action="store_true")
    args = parser.parse_args()

    harness = Harness()
    sft, prefs = build(harness.log_dir, min_score=args.min_score, drop_system=args.drop_system)
    write_jsonl(args.out_dir / "sft_lesson_plans.jsonl", sft)
    write_jsonl(args.out_dir / "preference_lesson_plans.jsonl", prefs)
    edited = sum(1 for row in sft if row["meta"]["edited"])
    print(f"SFT examples: {len(sft)} ({edited} edited by the teacher, {len(sft) - edited} accepted as is)")
    print(f"Preference pairs: {len(prefs)}")
    print(f"Written to {args.out_dir}")


if __name__ == "__main__":
    main()
