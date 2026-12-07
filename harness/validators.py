"""Structural checks shared by the dataset generator, the harness and the eval runner.

They catch format and methodology violations that prompting alone cannot
guarantee. They do not judge pedagogical quality: that is what the teacher's
correction and the eval set's reference plans are for.
"""
from __future__ import annotations

import json
import re

VALID_R_STEPS = {1, 2, 3, 4, 5, 6}
VALID_SECTIONS = set(range(1, 13))  # REAL_MODEL_PROMPT.md has §1-§12
MATH_FORBIDDEN_TOKENS = ("PPP", "ESA", "TBL")
LESSON_REQUIRED_KEYS = ("title", "summary", "blocks", "checklistInterpretation", "adaptation", "riskFlags", "teacherNote")


def parse_json_output(text: str) -> dict | None:
    """Parse model output as a JSON object, tolerating a ```json fence."""
    if not isinstance(text, str):
        return text if isinstance(text, dict) else None
    cleaned = text.strip()
    fence = re.match(r"^```(?:json)?\s*(.*?)\s*```$", cleaned, re.S)
    if fence:
        cleaned = fence.group(1)
    try:
        value = json.loads(cleaned)
    except json.JSONDecodeError:
        return None
    return value if isinstance(value, dict) else None


def hallucinated_reference(text: str) -> str | None:
    for match in re.finditer(r"\bR(\d+)\b", text):
        if int(match.group(1)) not in VALID_R_STEPS:
            return f"references R{match.group(1)}, but only R1-R6 exist"
    for match in re.finditer(r"§(\d+)", text):
        if int(match.group(1)) not in VALID_SECTIONS:
            return f"references §{match.group(1)}, but only §1-§12 exist"
    return None


def math_borrows_english_staging(serialized: str) -> str | None:
    for token in MATH_FORBIDDEN_TOKENS:
        if re.search(rf"\b{token}\b", serialized):
            return f"Math lesson borrows English staging model ({token}), violates §11"
    return None


def lesson_checks(output: dict | None, *, subject: str | None = None, duration: int | None = None,
                  readiness: str | None = None) -> dict[str, str | None]:
    """Run every lesson-plan check. Returns {check_name: None if passed else reason}."""
    results: dict[str, str | None] = {}
    if output is None:
        return {"json_parse": "output is not a JSON object"}
    results["json_parse"] = None

    missing = [key for key in LESSON_REQUIRED_KEYS if key not in output]
    results["required_keys"] = f"missing {missing}" if missing else None

    blocks = output.get("blocks")
    if not isinstance(blocks, list) or not blocks:
        results["blocks"] = "no blocks array"
    else:
        bad = [i for i, b in enumerate(blocks) if not isinstance(b, dict) or not b.get("title") or not b.get("description")]
        results["blocks"] = f"blocks without title/description: {bad}" if bad else None
        if duration:
            try:
                total = sum(int(b.get("minutes", 0)) for b in blocks if isinstance(b, dict))
            except (TypeError, ValueError):
                total = -1
            # CALIBRATE: 5 minutes of slack, same spirit as REAL_MODEL_PROMPT.md thresholds.
            results["minutes_sum"] = None if abs(total - duration) <= 5 else f"blocks sum to {total} min, lesson is {duration}"

    serialized = json.dumps(output, ensure_ascii=False)
    results["references"] = hallucinated_reference(serialized)
    if subject == "Math":
        results["math_staging"] = math_borrows_english_staging(serialized)
    if readiness:
        pre = str((output.get("checklistInterpretation") or {}).get("pre", ""))
        results["readiness"] = None if readiness.lower() in pre.lower() else f"expected readiness {readiness!r}, got {pre[:80]!r}"
    return results
