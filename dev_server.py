import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from api.tts import handle_tts_options, handle_tts_post
from api.chat import handle_chat_options, handle_chat_get, handle_chat_post


def load_local_env():
    for fname in (".env", ".env.local"):
        p = Path(__file__).resolve().parent / fname
        if not p.exists():
            continue
        for line in p.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k:
                os.environ[k] = v


class SelviDevHandler(SimpleHTTPRequestHandler):
    def do_OPTIONS(self):
        path = self.path.rstrip("/")
        if path == "/api/tts":
            handle_tts_options(self)
        elif path == "/api/chat":
            handle_chat_options(self)
        else:
            self.send_response(204)
            self.end_headers()

    def do_GET(self):
        if self.path.rstrip("/") == "/api/chat":
            handle_chat_get(self)
        else:
            super().do_GET()

    def do_POST(self):
        path = self.path.rstrip("/")
        if path == "/api/tts":
            handle_tts_post(self)
        elif path == "/api/chat":
            handle_chat_post(self)
        else:
            self.send_error(404, "Endpoint not found")


if __name__ == "__main__":
    load_local_env()
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), SelviDevHandler)
    print(f"Selvi local dev server running at http://127.0.0.1:{port}")
    server.serve_forever()
