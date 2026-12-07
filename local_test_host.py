from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from harness.service import Harness, HarnessError

ROOT = Path(__file__).resolve().parent
STATIC_ROOT = ROOT
DEFAULT_PORT = 8000
# Data the harness writes (logs, budget counters) must never be served as static files.
PRIVATE_DIRS = ("data", "evals", ".git")

HARNESS = Harness()


class TestHostHandler(BaseHTTPRequestHandler):
    server_version = "TeacherSupportTestHost/1.0"

    def log_message(self, format: str, *args) -> None:
        print(f"{self.address_string()} - {format % args}")

    def _send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def _send_text(self, status: int, text: str, content_type: str = "text/plain; charset=utf-8") -> None:
        body = text.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def _serve_file(self, path: Path) -> None:
        if not path.exists() or not path.is_file():
            self.send_error(404, "Not Found")
            return
        content_type = "text/plain; charset=utf-8"
        if path.suffix == ".html":
            content_type = "text/html; charset=utf-8"
        elif path.suffix == ".css":
            content_type = "text/css; charset=utf-8"
        elif path.suffix == ".js":
            content_type = "application/javascript; charset=utf-8"
        elif path.suffix == ".md":
            content_type = "text/markdown; charset=utf-8"
        elif path.suffix == ".json":
            content_type = "application/json; charset=utf-8"
        body = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Teacher-Id, X-School-Id")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/health":
            return self._send_json(200, {"ok": True, "service": "TeacherSupport test host"})
        if parsed.path == "/":
            return self._serve_file(STATIC_ROOT / "index.html")
        if parsed.path == "/api/llm/config":
            query = parse_qs(parsed.query)
            teacher_id, school_id = self._identity()
            return self._send_json(200, HARNESS.describe(teacher_id or query.get("teacher", [""])[0], school_id))
        if parsed.path.startswith("/v1/") or parsed.path.startswith("/api/"):
            return self.send_error(405, "Method Not Allowed")
        if parsed.path.lstrip("/").split("/", 1)[0] in PRIVATE_DIRS:
            return self.send_error(403, "Forbidden")

        target = (STATIC_ROOT / parsed.path.lstrip("/")).resolve()
        if not str(target).startswith(str(STATIC_ROOT.resolve())):
            return self.send_error(403, "Forbidden")
        if target.is_dir():
            target = target / "index.html"
        return self._serve_file(target)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/v1/chat/completions":
            return self.handle_chat_completions()
        if parsed.path in ("/api/llm/generate", "/api/llm/feedback"):
            return self.handle_harness(parsed.path.rsplit("/", 1)[-1])
        return self.send_error(404, "Not Found")

    def _identity(self) -> tuple[str, str | None]:
        # No auth yet: the browser says who it is. Fine for a pilot on a trusted
        # machine; put real authentication in front of this before going public.
        teacher_id = (self.headers.get("X-Teacher-Id") or "").strip()[:80]
        school_id = (self.headers.get("X-School-Id") or "").strip()[:80] or None
        return teacher_id, school_id

    def handle_harness(self, action: str) -> None:
        length = int(self.headers.get("Content-Length", "0") or "0")
        try:
            request = json.loads(self.rfile.read(length).decode("utf-8") if length else "{}")
        except json.JSONDecodeError:
            return self._send_json(400, {"error": "body is not JSON"})
        teacher_id, school_id = self._identity()
        if not teacher_id:
            return self._send_json(400, {"error": "X-Teacher-Id header is required"})
        try:
            if action == "generate":
                result = HARNESS.generate(request, teacher_id, school_id)
            else:
                result = HARNESS.feedback(request, teacher_id, school_id)
        except HarnessError as exc:
            return self._send_json(exc.status, {"error": str(exc), **exc.extra})
        return self._send_json(200, result)

    def handle_chat_completions(self) -> None:
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw_body = self.rfile.read(length).decode("utf-8") if length else "{}"
        try:
            payload = json.loads(raw_body)
        except json.JSONDecodeError:
            payload = {}

        user_text = ""
        messages = payload.get("messages") or []
        for message in reversed(messages):
            if message.get("role") == "user":
                user_text = message.get("content", "")
                break

        language = "EN"
        model_name = payload.get("model", "qwen2.5-3b-instruct")
        if "\"language\": \"SK\"" in user_text or '"language": "SK"' in user_text:
            language = "SK"

        title = "TeacherSupport lesson plan" if language == "EN" else "Plán hodiny TeacherSupport"
        summary = (
            "Practical lesson plan generated by the local test host."
            if language == "EN"
            else "Praktický plán hodiny vygenerovaný lokálnym testovacím hostom."
        )

        blocks = [
            {"title": "Warm-up" if language == "EN" else "Rozohriatie", "minutes": 10, "description": "Short starter activity." if language == "EN" else "Krátka úvodná aktivita."},
            {"title": "Guided practice" if language == "EN" else "Riadené precvičenie", "minutes": 15, "description": "Teacher-led examples with feedback." if language == "EN" else "Ukážky vedené učiteľom so spätnou väzbou."},
            {"title": "Independent task" if language == "EN" else "Samostatná úloha", "minutes": 10, "description": "Short independent work." if language == "EN" else "Krátka samostatná práca."},
            {"title": "Exit ticket" if language == "EN" else "Exit ticket", "minutes": 10, "description": "Quick check and homework suggestion." if language == "EN" else "Rýchla kontrola a návrh domácej úlohy."},
        ]

        response = {
            "id": "chatcmpl-local-test",
            "object": "chat.completion",
            "created": 0,
            "model": model_name,
            "choices": [
                {
                    "index": 0,
                    "finish_reason": "stop",
                    "message": {
                        "role": "assistant",
                        "content": json.dumps(
                            {
                                "title": title,
                                "summary": summary,
                                "blocks": blocks,
                                "checklistInterpretation": {
                                    "pre": "Student seems ready." if language == "EN" else "Žiak vyzerá pripravený.",
                                    "post": "Goal was mostly achieved." if language == "EN" else "Cieľ bol väčšinou splnený.",
                                },
                                "adaptation": {
                                    "summary": "Use the next lesson to increase challenge slightly." if language == "EN" else "V ďalšej hodine mierne zvýš náročnosť.",
                                    "bullets": [
                                        "Keep blocks short.",
                                        "Use one more check question."
                                    ] if language == "EN" else [
                                        "Udrž bloky krátke.",
                                        "Pridaj ešte jednu kontrolnú otázku."
                                    ]
                                },
                                "riskFlags": [],
                                "teacherNote": "Local test host response."
                            },
                            ensure_ascii=False
                        )
                    }
                }
            ]
        }
        self._send_json(200, response)


def main() -> None:
    port = DEFAULT_PORT
    server = ThreadingHTTPServer(("127.0.0.1", port), TestHostHandler)
    print(f"TeacherSupport local test host running at http://127.0.0.1:{port}")
    print(f"Static app: http://127.0.0.1:{port}/")
    print("Mock model endpoint: /v1/chat/completions")
    print("Harness: /api/llm/generate, /api/llm/feedback, /api/llm/config")
    for task, info in HARNESS.describe()["tasks"].items():
        key_note = "" if info["has_key"] else "  (API key env var not set!)"
        print(f"  {task}: {info['provider']}/{info['model']}{key_note}")
    print(f"  logs: {HARNESS.log_dir}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("Shutting down...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
