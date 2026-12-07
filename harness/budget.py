"""Daily and monthly token budgets per teacher and per school.

Counts are kept in a small JSON file next to the logs. This is enough for a
pilot on one server; move it to a database together with real auth. Scaleway
can also enforce per-project limits on its side; this layer adds the
per-teacher and per-school split so one school cannot burn the whole budget.
"""
from __future__ import annotations

import json
import threading
from datetime import datetime, timezone
from pathlib import Path

_LOCK = threading.Lock()
STATE_FILE = "budget_usage.json"


class BudgetExceeded(Exception):
    def __init__(self, scope: str, period: str, used: int, limit: int):
        super().__init__(f"{scope} {period} token budget exhausted ({used}/{limit})")
        self.scope, self.period, self.used, self.limit = scope, period, used, limit


def _periods(now: datetime | None = None) -> dict[str, str]:
    now = now or datetime.now(timezone.utc)
    return {"daily": now.strftime("%Y-%m-%d"), "monthly": now.strftime("%Y-%m")}


class BudgetTracker:
    def __init__(self, config: dict, log_dir: Path):
        self.cfg = config.get("budgets", {})
        self.path = log_dir / STATE_FILE

    @property
    def enabled(self) -> bool:
        return bool(self.cfg.get("enabled"))

    def _load(self) -> dict:
        if not self.path.exists():
            return {}
        try:
            return json.loads(self.path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return {}

    def _save(self, state: dict) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")
        tmp.replace(self.path)

    def limits(self, kind: str, ident: str) -> dict[str, int]:
        default = self.cfg.get("default", {})
        override = self.cfg.get(f"{kind}s", {}).get(ident, {})
        return {
            period: int(override.get(f"{period}_tokens", default.get(f"{kind}_{period}_tokens", 0)) or 0)
            for period in ("daily", "monthly")
        }

    def _scopes(self, teacher_id: str, school_id: str | None) -> list[tuple[str, str]]:
        scopes = [("teacher", teacher_id or "anonymous")]
        if school_id:
            scopes.append(("school", school_id))
        return scopes

    def usage(self, teacher_id: str, school_id: str | None) -> dict:
        state, periods = self._load(), _periods()
        report = {}
        for kind, ident in self._scopes(teacher_id, school_id):
            limits = self.limits(kind, ident)
            report[kind] = {
                "id": ident,
                **{period: {"used": state.get(f"{kind}:{ident}:{key}", 0), "limit": limits[period]}
                   for period, key in periods.items()},
            }
        return report

    def check(self, teacher_id: str, school_id: str | None) -> None:
        if not self.enabled:
            return
        for kind, info in self.usage(teacher_id, school_id).items():
            for period in ("daily", "monthly"):
                used, limit = info[period]["used"], info[period]["limit"]
                if limit and used >= limit:
                    raise BudgetExceeded(f"{kind} {info['id']}", period, used, limit)

    def record(self, teacher_id: str, school_id: str | None, tokens: int) -> None:
        if not self.enabled or tokens <= 0:
            return
        periods = _periods()
        with _LOCK:
            state = self._load()
            # Keep only the current day/month keys so the file never grows.
            state = {k: v for k, v in state.items() if k.rsplit(":", 1)[-1] in periods.values()}
            for kind, ident in self._scopes(teacher_id, school_id):
                for key in periods.values():
                    counter = f"{kind}:{ident}:{key}"
                    state[counter] = state.get(counter, 0) + int(tokens)
            self._save(state)
