from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import urlparse

from model import forecast_from_model, train_monthly_model


def load_local_env() -> None:
    root = os.path.dirname(os.path.dirname(__file__))
    env_path = os.path.join(root, ".env.local")
    if not os.path.exists(env_path):
        return
    with open(env_path, "r", encoding="utf-8") as env_file:
        for raw_line in env_file:
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_local_env()
HOST = os.environ.get("MONEYPILOT_BACKEND_HOST", "127.0.0.1")
PORT = int(os.environ.get("MONEYPILOT_BACKEND_PORT", "8787"))


class MoneyPilotHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_cors_headers()
        self.end_headers()

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/":
            self.send_json(
                {
                    "name": "MoneyPilot AI Local Backend",
                    "status": "running",
                    "mode": "local-free-stdlib",
                    "endpoints": {
                        "health": "GET /health",
                        "expenseForecast": "POST /forecast/expenses",
                    },
                    "note": "The mobile app does not require this backend. It is optional for desktop training and testing.",
                }
            )
            return
        if path == "/health":
            self.send_json({"status": "ok", "mode": "local-free-stdlib"})
            return
        self.send_json({"error": "Not found"}, status=404)

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if path != "/forecast/expenses":
            self.send_json({"error": "Not found"}, status=404)
            return

        try:
            payload = self.read_json()
            expenses = payload.get("expenses", [])
            periods = int(payload.get("periods", 3))
            periods = max(1, min(periods, 12))
            model = train_monthly_model(expenses)
            self.send_json(
                {
                    "model": model["model"],
                    "generatedAt": model["trainedAt"],
                    "points": forecast_from_model(model, periods),
                }
            )
        except Exception as exc:
            self.send_json({"error": str(exc)}, status=400)

    def read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length == 0:
            return {}
        body = self.rfile.read(length).decode("utf-8")
        return json.loads(body)

    def send_json(self, payload: dict[str, Any], status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def log_message(self, format: str, *args: Any) -> None:
        print(f"[MoneyPilotBackend] {self.address_string()} - {format % args}")


def run() -> None:
    server = ThreadingHTTPServer((HOST, PORT), MoneyPilotHandler)
    print(f"MoneyPilot AI backend running on http://{HOST}:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    run()
