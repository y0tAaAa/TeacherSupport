"""Load harness.config.json and resolve which provider/model a task uses."""
from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = Path(os.environ.get("HARNESS_CONFIG", ROOT / "harness.config.json"))


@dataclass(frozen=True)
class TaskTarget:
    task: str
    provider: str
    model: str
    base_url: str
    api_key: str | None
    temperature: float
    max_tokens: int
    json_output: bool


def load_config(path: Path | None = None) -> dict:
    with open(path or CONFIG_PATH, encoding="utf-8") as fh:
        return json.load(fh)


def resolve_task(config: dict, task: str, provider: str | None = None, model: str | None = None) -> TaskTarget:
    tasks = config.get("tasks", {})
    if task not in tasks:
        raise KeyError(f"unknown task {task!r}; known: {sorted(tasks)}")
    spec = tasks[task]
    provider_name = provider or os.environ.get("HARNESS_PROVIDER") or spec["provider"]
    model_name = model or os.environ.get("HARNESS_MODEL") or spec["model"]
    providers = config.get("providers", {})
    if provider_name not in providers:
        raise KeyError(f"unknown provider {provider_name!r}; known: {sorted(providers)}")
    prov = providers[provider_name]
    key_env = prov.get("api_key_env")
    return TaskTarget(
        task=task,
        provider=provider_name,
        model=model_name,
        base_url=prov["base_url"].rstrip("/"),
        api_key=os.environ.get(key_env) if key_env else None,
        temperature=float(spec.get("temperature", 0.2)),
        max_tokens=int(spec.get("max_tokens", 1500)),
        json_output=bool(spec.get("json_output", False)),
    )


def resolve_path(config: dict, relative: str) -> Path:
    path = Path(relative)
    return path if path.is_absolute() else ROOT / path
