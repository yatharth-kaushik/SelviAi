import json
import os
import threading
import time
import urllib.error
import urllib.request
from collections import defaultdict
from http.server import BaseHTTPRequestHandler

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
RATE_LIMIT_MAX = 20
RATE_LIMIT_WINDOW = 60
MAX_MESSAGES = 40
MAX_MSG_CHARS = 8000
MAX_TOTAL_CHARS = 32000
MAX_TOKENS = 2048

_rate_lock = threading.Lock()
_rate_buckets = defaultdict(list)


def _get_client_ip(req_handler):
    xff = (req_handler.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
    if xff:
        return xff
    xri = (req_handler.headers.get("X-Real-IP") or "").strip()
    if xri:
        return xri
    return req_handler.client_address[0] if getattr(req_handler, "client_address", None) else "unknown"


def _check_rate_limit(ip):
    now = time.monotonic()
    with _rate_lock:
        recent = [t for t in _rate_buckets[ip] if now - t < RATE_LIMIT_WINDOW]
        if len(recent) >= RATE_LIMIT_MAX:
            _rate_buckets[ip] = recent
            retry_after = max(1, int(RATE_LIMIT_WINDOW - (now - recent[0])))
            return False, retry_after
        recent.append(now)
        _rate_buckets[ip] = recent
        return True, 0


def _send_json_error(req_handler, status, message, extra_headers=None):
    err = json.dumps({"error": {"message": message}}).encode("utf-8")
    req_handler.send_response(status)
    send_cors(req_handler)
    req_handler.send_header("Content-Type", "application/json")
    req_handler.send_header("Cache-Control", "no-store")
    if extra_headers:
        for k, v in extra_headers.items():
            req_handler.send_header(k, v)
    req_handler.send_header("Content-Length", str(len(err)))
    req_handler.end_headers()
    req_handler.wfile.write(err)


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
        _send_json_error(req_handler, 401, "GROQ_API_KEY is not configured on server.")
        return

    if not user_key:
        allowed, retry_after = _check_rate_limit(_get_client_ip(req_handler))
        if not allowed:
            _send_json_error(
                req_handler,
                429,
                f"Rate limit reached ({RATE_LIMIT_MAX} requests/min). Please wait {retry_after}s or use your own API key.",
                {"Retry-After": str(retry_after)},
            )
            return

    try:
        length = int(req_handler.headers.get("Content-Length", "0"))
    except ValueError:
        length = 0

    if length <= 0 or length > 6_000_000:
        _send_json_error(req_handler, 400, "Invalid request size.")
        return

    raw_body = req_handler.rfile.read(length)
    try:
        parsed = json.loads(raw_body.decode("utf-8"))
        if not isinstance(parsed, dict):
            raise ValueError("Payload must be a JSON object.")
    except Exception:
        _send_json_error(req_handler, 400, "Invalid JSON payload.")
        return

    messages = parsed.get("messages")
    if not isinstance(messages, list) or not messages or len(messages) > MAX_MESSAGES:
        _send_json_error(req_handler, 400, f"Messages must be a list of 1 to {MAX_MESSAGES} items.")
        return

    total_chars = 0
    for msg in messages:
        if not isinstance(msg, dict):
            _send_json_error(req_handler, 400, "Invalid message format.")
            return
        content = msg.get("content", "")
        if isinstance(content, str):
            msg_len = len(content)
        elif isinstance(content, list):
            msg_len = sum(len(part.get("text", "")) for part in content if isinstance(part, dict) and part.get("type") == "text")
        else:
            msg_len = 0
        if msg_len > MAX_MSG_CHARS:
            _send_json_error(req_handler, 400, f"Message exceeds maximum length of {MAX_MSG_CHARS} characters.")
            return
        total_chars += msg_len

    if total_chars > MAX_TOTAL_CHARS:
        _send_json_error(req_handler, 400, f"Conversation exceeds maximum total length of {MAX_TOTAL_CHARS} characters.")
        return

    try:
        req_tokens = int(parsed.get("max_tokens", MAX_TOKENS))
    except (TypeError, ValueError):
        req_tokens = MAX_TOKENS
    parsed["max_tokens"] = max(1, min(req_tokens, MAX_TOKENS))

    is_stream = bool(parsed.get("stream", False))
    forward_body = json.dumps(parsed).encode("utf-8")

    req = urllib.request.Request(
        GROQ_URL,
        data=forward_body,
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
