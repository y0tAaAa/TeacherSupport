"""Append-only JSONL logs of generations and teacher corrections.

One line per event, so the files can be concatenated, grepped, and turned into
SFT / preference datasets by harness/export.py without a database.

generations.jsonl  schema "ts.generation.v1"
  id, ts, task, provider, model, prompt_version, params, teacher_id, school_id,
  messages (what the model saw, names redacted), output_raw, output_parsed,
  checks, usage, latency_ms, error
corrections.jsonl  schema "ts.correction.v1"
  id, ts, generation_id, teacher_id, school_id, final_output (what the teacher
  kept after editing), edited, similarity, signals (checklists, score, rating)
"""
from __future__ import annotations

import json
import re
import secrets
import threading
from datetime import datetime, timezone
from pathlib import Path

_LOCK = threading.Lock()

GENERATIONS = "generations.jsonl"
CORRECTIONS = "corrections.jsonl"


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def new_id(prefix: str) -> str:
    return f"{prefix}_{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}_{secrets.token_hex(4)}"


def append(log_dir: Path, filename: str, record: dict) -> None:
    log_dir.mkdir(parents=True, exist_ok=True)
    line = json.dumps(record, ensure_ascii=False)
    with _LOCK, open(log_dir / filename, "a", encoding="utf-8") as fh:
        fh.write(line + "\n")


def read_all(log_dir: Path, filename: str) -> list[dict]:
    path = log_dir / filename
    if not path.exists():
        return []
    records = []
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                try:
                    records.append(json.loads(line))
                except json.JSONDecodeError:
                    continue  # a torn line must not break the export
    return records


def find_generation(log_dir: Path, generation_id: str) -> dict | None:
    for record in reversed(read_all(log_dir, GENERATIONS)):
        if record.get("id") == generation_id:
            return record
    return None


# Default names from the app's demo state; replacing them would mangle ordinary words.
_PLACEHOLDER_NAMES = {"teacher", "student", "demo", "demo student", "tutor"}


def redact(value, names: list[str], placeholder: str = "[STUDENT]"):
    """Replace known personal names anywhere in a JSON-like value."""
    full = {n.strip() for n in names if isinstance(n, str) and len(n.strip()) >= 2 and n.strip().lower() not in _PLACEHOLDER_NAMES}
    # Notes often use just the first name ("Peter likes visuals"), so redact each
    # capitalised part of a full name too. Short parts are skipped to avoid
    # mangling ordinary words.
    parts = {p for n in full for p in re.split(r"\s+", n) if len(p) >= 3 and p[:1].isupper() and p.lower() not in _PLACEHOLDER_NAMES}
    if not full:
        return value
    patterns = [re.compile(rf"(?<!\w){re.escape(n)}(?!\w)") for n in sorted(full | parts, key=len, reverse=True)]

    def walk(item):
        if isinstance(item, str):
            for pattern in patterns:
                item = pattern.sub(placeholder, item)
            return item
        if isinstance(item, list):
            return [walk(x) for x in item]
        if isinstance(item, dict):
            return {k: walk(v) for k, v in item.items()}
        return item

    return walk(value)
