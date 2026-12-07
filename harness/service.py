"""Glue between HTTP handlers / eval runner and the harness pieces."""
from __future__ import annotations

import difflib
import hashlib
import json
from pathlib import Path

from . import logstore
from .budget import BudgetTracker
from .config import ROOT, load_config, resolve_path, resolve_task
from .llm import LLMError, chat
from .validators import lesson_checks, parse_json_output

PROMPT_PATH = ROOT / "REAL_MODEL_PROMPT.md"
PROMPT_BEGIN, PROMPT_END = "<!-- PROMPT:BEGIN -->", "<!-- PROMPT:END -->"


class HarnessError(Exception):
    def __init__(self, message: str, status: int = 400, extra: dict | None = None):
        super().__init__(message)
        self.status, self.extra = status, extra or {}


def load_system_prompt() -> str:
    text = PROMPT_PATH.read_text(encoding="utf-8")
    start, end = text.find(PROMPT_BEGIN), text.find(PROMPT_END)
    if start == -1 or end <= start:
        return text.strip()
    return text[start + len(PROMPT_BEGIN):end].strip()


def prompt_version(prompt: str) -> str:
    return hashlib.sha256(prompt.encode("utf-8")).hexdigest()[:12]


def lesson_messages(payload: dict, system_prompt: str) -> list[dict]:
    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": json.dumps(payload, ensure_ascii=False, indent=2)},
    ]


def _names_in_lesson_payload(payload: dict) -> tuple[list[str], list[str]]:
    student = (payload.get("student") or {}).get("name")
    teacher = (payload.get("teacher") or {}).get("name")
    return [student] if student else [], [teacher] if teacher else []


def _plan_text(blocks) -> str:
    if not isinstance(blocks, list):
        return ""
    return "\n".join(
        f"{b.get('title', '')}|{b.get('minutes', '')}|{b.get('description', '')}"
        for b in blocks if isinstance(b, dict)
    )


class Harness:
    def __init__(self, config: dict | None = None):
        self.config = config or load_config()
        self.log_dir = resolve_path(self.config, self.config.get("logging", {}).get("dir", "data/harness"))
        self.redact_names = bool(self.config.get("logging", {}).get("redact_names", True))
        self.budget = BudgetTracker(self.config, self.log_dir)

    # ── public info for the UI (no secrets) ───────────────────────────────────
    def describe(self, teacher_id: str = "", school_id: str | None = None) -> dict:
        tasks = {}
        for name in self.config.get("tasks", {}):
            target = resolve_task(self.config, name)
            tasks[name] = {"provider": target.provider, "model": target.model, "has_key": bool(target.api_key) or target.provider == "local-mock"}
        return {
            "tasks": tasks,
            "prompt_version": prompt_version(load_system_prompt()),
            "budgets_enabled": self.budget.enabled,
            "usage": self.budget.usage(teacher_id, school_id) if teacher_id else None,
        }

    # ── generation ────────────────────────────────────────────────────────────
    def generate(self, request: dict, teacher_id: str, school_id: str | None) -> dict:
        task = request.get("task")
        if task == "lesson_plan":
            payload = request.get("input")
            if not isinstance(payload, dict):
                raise HarnessError("lesson_plan needs an 'input' object")
            system_prompt = load_system_prompt()
            students, teachers = _names_in_lesson_payload(payload)
            if self.redact_names:
                # The model does not need real names to plan a lesson (GDPR data minimisation).
                payload = logstore.redact(logstore.redact(payload, students), teachers, "[TEACHER]")
            messages = lesson_messages(payload, system_prompt)
            logged_messages = messages
            pv = prompt_version(system_prompt)
            check_args = {
                "subject": (payload.get("lesson") or {}).get("subject"),
                "duration": _int_or_none((payload.get("lesson") or {}).get("duration")),
            }
        elif task == "chat":
            messages = request.get("messages")
            if not isinstance(messages, list) or not messages:
                raise HarnessError("chat needs a 'messages' list")
            names = request.get("redact") or []
            logged_messages = logstore.redact(messages, names) if self.redact_names else messages
            system = next((m.get("content", "") for m in messages if m.get("role") == "system"), "")
            pv = prompt_version(system)
            check_args = None
        else:
            raise HarnessError(f"unknown task {task!r}")

        try:
            self.budget.check(teacher_id, school_id)
        except Exception as exc:  # BudgetExceeded
            raise HarnessError(str(exc), status=429, extra={"budget": self.budget.usage(teacher_id, school_id)}) from exc

        target = resolve_task(self.config, task)
        record = {
            "schema": "ts.generation.v1",
            "id": logstore.new_id("gen"),
            "ts": logstore.now_iso(),
            "task": task,
            "provider": target.provider,
            "model": target.model,
            "prompt_version": pv,
            "params": {"temperature": target.temperature, "max_tokens": target.max_tokens, "json_output": target.json_output},
            "teacher_id": teacher_id,
            "school_id": school_id,
            "messages": logged_messages,
            "output_raw": None,
            "output_parsed": None,
            "checks": None,
            "usage": None,
            "latency_ms": None,
            "error": None,
        }
        try:
            result = chat(target, messages)
        except LLMError as exc:
            record["error"] = str(exc)
            logstore.append(self.log_dir, logstore.GENERATIONS, record)
            raise HarnessError(str(exc), status=502, extra={"generation_id": record["id"]}) from exc

        self.budget.record(teacher_id, school_id, int(result.usage.get("total_tokens", 0)))
        parsed = parse_json_output(result.content) if target.json_output else None
        checks = lesson_checks(parsed, **check_args) if check_args is not None else None
        content_for_log = logstore.redact(result.content, request.get("redact") or []) if (self.redact_names and task == "chat") else result.content
        record.update({
            "output_raw": content_for_log,
            "output_parsed": parsed,
            "checks": checks,
            "usage": result.usage,
            "latency_ms": result.latency_ms,
        })
        logstore.append(self.log_dir, logstore.GENERATIONS, record)
        return {
            "generation_id": record["id"],
            "provider": target.provider,
            "model": target.model,
            "content": result.content,
            "output": parsed,
            "checks": checks,
            "usage": result.usage,
        }

    # ── teacher correction ────────────────────────────────────────────────────
    def feedback(self, request: dict, teacher_id: str, school_id: str | None) -> dict:
        generation_id = request.get("generation_id")
        final_output = request.get("final_output")
        if not generation_id or not isinstance(final_output, dict):
            raise HarnessError("feedback needs 'generation_id' and a 'final_output' object")
        generation = logstore.find_generation(self.log_dir, generation_id)
        if generation is None:
            raise HarnessError(f"unknown generation {generation_id}", status=404)
        names = request.get("redact") or []
        if self.redact_names:
            final_output = logstore.redact(final_output, names)
        model_text = _plan_text((generation.get("output_parsed") or {}).get("blocks"))
        final_text = _plan_text(final_output.get("blocks"))
        similarity = round(difflib.SequenceMatcher(None, model_text, final_text).ratio(), 4)
        record = {
            "schema": "ts.correction.v1",
            "id": logstore.new_id("cor"),
            "ts": logstore.now_iso(),
            "generation_id": generation_id,
            "task": generation.get("task"),
            "teacher_id": teacher_id,
            "school_id": school_id,
            "final_output": final_output,
            "edited": model_text != final_text,
            "similarity": similarity,
            "signals": request.get("signals") or {},
        }
        logstore.append(self.log_dir, logstore.CORRECTIONS, record)
        return {"correction_id": record["id"], "edited": record["edited"], "similarity": similarity}


def _int_or_none(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None
