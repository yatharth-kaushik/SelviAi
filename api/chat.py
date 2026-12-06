import json
import os
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"


def send_cors(req_handler):
    req_handler.send_header("Access-Control-Allow-Origin", "*")
    req_handler.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    req_handler.send_header("Access-Control-Allow-Headers", "Content-Type, X-Groq-Key")


def handle_chat_options(req_handler):
    req_handler.send_response(204)
    send_cors(req_handler)
    req_handler.end_headers()


def handle_chat_get(req_handler):
    configured = bool(os.environ.get("GROQ_API_KEY", "").strip())
    google_client_id = (
        os.environ.get("GOOGLE_CLIENT_ID", "")
        or os.environ.get("Google_ClientID", "")
    ).strip()
    body = json.dumps({
        "configured": configured,
        "googleClientId": google_client_id,
    }).encode("utf-8")
    req_handler.send_response(200)
    send_cors(req_handler)
    req_handler.send_header("Content-Type", "application/json")
    req_handler.send_header("Cache-Control", "no-store")
    req_handler.send_header("Content-Length", str(len(body)))
    req_handler.end_headers()
    req_handler.wfile.write(body)


def handle_chat_post(req_handler):
    user_key = (req_handler.headers.get("X-Groq-Key") or "").strip()
    api_key = user_key or os.environ.get("GROQ_API_KEY", "").strip()
    if not api_key:
        err = json.dumps({"error": {"message": "GROQ_API_KEY is not configured on server."}}).encode("utf-8")
        req_handler.send_response(401)
        send_cors(req_handler)
        req_handler.send_header("Content-Type", "application/json")
        req_handler.send_header("Content-Length", str(len(err)))
        req_handler.end_headers()
        req_handler.wfile.write(err)
        return

    try:
        length = int(req_handler.headers.get("Content-Length", "0"))
    except ValueError:
        length = 0

    if length <= 0 or length > 6_000_000:
        err = json.dumps({"error": {"message": "Invalid request size."}}).encode("utf-8")
        req_handler.send_response(400)
        send_cors(req_handler)
        req_handler.send_header("Content-Type", "application/json")
        req_handler.end_headers()
        req_handler.wfile.write(err)
        return

    raw_body = req_handler.rfile.read(length)
    try:
        parsed = json.loads(raw_body.decode("utf-8"))
        is_stream = bool(parsed.get("stream", False))
    except Exception:
        is_stream = False

    req = urllib.request.Request(
        GROQ_URL,
        data=raw_body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "User-Agent": "Selvi-Proxy/1.0",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            req_handler.send_response(resp.status)
            send_cors(req_handler)
            req_handler.send_header(
                "Content-Type",
                "text/event-stream" if is_stream else "application/json",
            )
            req_handler.send_header("Cache-Control", "no-store")
            req_handler.end_headers()
            while True:
                chunk = resp.read(1024)
                if not chunk:
                    break
                req_handler.wfile.write(chunk)
                req_handler.wfile.flush()
    except urllib.error.HTTPError as exc:
        err_body = exc.read()
        req_handler.send_response(exc.code)
        send_cors(req_handler)
        req_handler.send_header("Content-Type", "application/json")
        req_handler.send_header("Content-Length", str(len(err_body)))
        req_handler.end_headers()
        req_handler.wfile.write(err_body)
    except Exception as exc:
        err_body = json.dumps({"error": {"message": str(exc)}}).encode("utf-8")
        req_handler.send_response(500)
        send_cors(req_handler)
        req_handler.send_header("Content-Type", "application/json")
        req_handler.send_header("Content-Length", str(len(err_body)))
        req_handler.end_headers()
        req_handler.wfile.write(err_body)


class handler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        handle_chat_options(self)

    def do_GET(self):
        handle_chat_get(self)

    def do_POST(self):
        handle_chat_post(self)
