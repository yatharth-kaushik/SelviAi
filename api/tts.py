import asyncio
import json
import re
from http.server import BaseHTTPRequestHandler
import edge_tts

ALLOWED_VOICES = {
    "en-US-AvaMultilingualNeural",
    "en-US-EmmaMultilingualNeural",
    "en-IN-NeerjaExpressiveNeural",
    "hi-IN-SwaraNeural",
    "hi-IN-MadhurNeural",
    "en-IN-NeerjaNeural",
    "en-US-AvaNeural",
    "en-US-AriaNeural",
    "en-US-GuyNeural",
}
DEFAULT_VOICE = "hi-IN-SwaraNeural"
MAX_TEXT_LEN = 2500
RATE_RE = re.compile(r"^[+-]\d{1,2}%$")


async def synthesize_mp3(text: str, voice: str, rate: str) -> bytes:
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate)
    chunks = []
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            chunks.append(chunk["data"])
    return b"".join(chunks)


def send_cors(req_handler):
    req_handler.send_header("Access-Control-Allow-Origin", "*")
    req_handler.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
    req_handler.send_header("Access-Control-Allow-Headers", "Content-Type")


def handle_tts_options(req_handler):
    req_handler.send_response(204)
    send_cors(req_handler)
    req_handler.end_headers()


def handle_tts_post(req_handler):
    try:
        length = int(req_handler.headers.get("Content-Length", "0"))
    except ValueError:
        length = 0

    if length <= 0 or length > 16384:
        req_handler.send_response(400)
        send_cors(req_handler)
        req_handler.send_header("Content-Type", "application/json")
        req_handler.end_headers()
        req_handler.wfile.write(json.dumps({"error": "Invalid request body size"}).encode())
        return

    try:
        payload = json.loads(req_handler.rfile.read(length).decode("utf-8"))
    except Exception:
        req_handler.send_response(400)
        send_cors(req_handler)
        req_handler.send_header("Content-Type", "application/json")
        req_handler.end_headers()
        req_handler.wfile.write(json.dumps({"error": "Invalid JSON"}).encode())
        return

    text = str(payload.get("text", "")).strip()
    if not text:
        req_handler.send_response(400)
        send_cors(req_handler)
        req_handler.send_header("Content-Type", "application/json")
        req_handler.end_headers()
        req_handler.wfile.write(json.dumps({"error": "Text is required"}).encode())
        return

    text = text[:MAX_TEXT_LEN]
    voice = payload.get("voice", DEFAULT_VOICE)
    if voice not in ALLOWED_VOICES:
        voice = DEFAULT_VOICE

    rate = str(payload.get("rate", "+0%"))
    if not RATE_RE.match(rate):
        rate = "+0%"

    try:
        audio_bytes = asyncio.run(synthesize_mp3(text, voice, rate))
        req_handler.send_response(200)
        send_cors(req_handler)
        req_handler.send_header("Content-Type", "audio/mpeg")
        req_handler.send_header("Content-Length", str(len(audio_bytes)))
        req_handler.send_header("Cache-Control", "no-store")
        req_handler.end_headers()
        req_handler.wfile.write(audio_bytes)
    except Exception as exc:
        req_handler.send_response(500)
        send_cors(req_handler)
        req_handler.send_header("Content-Type", "application/json")
        req_handler.end_headers()
        req_handler.wfile.write(json.dumps({"error": str(exc)}).encode())


class handler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        handle_tts_options(self)

    def do_POST(self):
        handle_tts_post(self)
