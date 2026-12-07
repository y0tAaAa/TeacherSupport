"""Minimal OpenAI-compatible chat completions client (urllib, no SDK)."""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field

from .config import TaskTarget


class LLMError(RuntimeError):
    def __init__(self, message: str, status: int | None = None):
        super().__init__(message)
        self.status = status


@dataclass
class LLMResult:
    content: str
    usage: dict = field(default_factory=dict)
    latency_ms: int = 0
    finish_reason: str | None = None
    raw_model: str | None = None


def estimate_tokens(text: str) -> int:
    # Rough fallback when a provider omits `usage`: ~4 characters per token.
    return max(1, len(text) // 4)


def chat(target: TaskTarget, messages: list[dict], timeout: int = 120) -> LLMResult:
    body: dict = {
        "model": target.model,
        "messages": messages,
        "temperature": target.temperature,
        "max_tokens": target.max_tokens,
    }
    if target.json_output:
        body["response_format"] = {"type": "json_object"}
    headers = {"Content-Type": "application/json"}
    if target.api_key:
        headers["Authorization"] = f"Bearer {target.api_key}"
    req = urllib.request.Request(
        f"{target.base_url}/chat/completions",
        data=json.dumps(body).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    started = time.monotonic()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        raise LLMError(f"provider returned HTTP {exc.code}: {detail}", status=exc.code) from exc
    except (urllib.error.URLError, TimeoutError) as exc:
        raise LLMError(f"provider unreachable: {exc}") from exc
    latency = int((time.monotonic() - started) * 1000)

    choice = (data.get("choices") or [{}])[0]
    content = (choice.get("message") or {}).get("content") or ""
    usage = data.get("usage") or {}
    if not usage.get("total_tokens"):
        prompt_tokens = estimate_tokens(json.dumps(messages, ensure_ascii=False))
        completion_tokens = estimate_tokens(content)
        usage = {
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": prompt_tokens + completion_tokens,
            "estimated": True,
        }
    return LLMResult(
        content=content,
        usage=usage,
        latency_ms=latency,
        finish_reason=choice.get("finish_reason"),
        raw_model=data.get("model"),
    )
