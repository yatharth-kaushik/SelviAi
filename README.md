<div align="center">

# ✨ SELVI v2.0

### A fast, voice-first AI companion — right in your browser.

Dual-theme **Floating Orb UI**, **Swara (`hi-IN-SwaraNeural`) Hindi + English voice**, multi-provider support (**Groq · OpenAI · Gemini**), live **HTML/SVG `▶ Preview`**, and `Ctrl + K` command palette.

![HTML](https://img.shields.io/badge/HTML-structure-orange?style=for-the-badge&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-Dual%20Theme-blue?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-yellow?style=for-the-badge&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Vercel%20API-Python%20Serverless-3776AB?style=for-the-badge&logo=python&logoColor=white)

</div>

---

## ✨ What's New in Selvi v2.0

- **Dual-Theme Floating Orb UI:** Switch seamlessly between **Dark Cosmic Obsidian** and **Light Lavender-Ivory** with a Cyber Sri Yantra emblem and reactive audio-level orb states (`idle`, `thinking`, `speaking`, `listening`).
- **Preloaded Cinematic Intro:** Plays pre-generated `hi-IN-SwaraNeural` MP3 audio (`assets/intro-1.mp3` – `intro-4.mp3`) synced with the landing dialogue, plus a subtle tap-to-hear fallback when browsers block unmuted autoplay.
- **Natural Hindi + English Voice (`SwaraNeural`):** Powered by `/api/tts` (`edge-tts`) with Hinglish-to-Devanagari TTS normalization for natural pronunciation, plus **Live Voice Call** mode and browser `speechSynthesis` fallback.
- **Multi-Provider Support:** Works out of the box via `/api/chat` (server-side Groq proxy), and supports **BYOK** (Groq, OpenAI, Gemini) with automatic provider detection.
- **Live Code `▶ Preview`:** Render HTML/CSS/SVG code blocks inside a sandboxed preview iframe directly in chat.
- **Power Tools:** `Ctrl + K` Command Palette, `/` slash commands, **Prompt Polish (`✨`)**, **File & Image Attach (`📎`)**, **Explore Personas**, **Profile Drawer** (with photo upload), and **`.md` Chat Export**.
- **Serverless Abuse Protection:** `/api/chat` enforces per-IP rate limiting (`20 req/min`), message count/length caps, and `max_tokens` clamping.

---

## 🔒 Privacy & Session Architecture

- **Browser-Memory Sessions:** Chats, sign-in details, and any user-entered API keys stay strictly in **browser RAM** for the active tab and clear on page refresh (no `localStorage` or `sessionStorage`).
- **Google Sign-In & Guest Mode:** Sign in via **Google Identity Services** or jump straight in as a Guest.
- **Server-Side Key Protection:** Selvi's `GROQ_API_KEY` stays strictly on the server in `api/chat.py` and is never exposed to frontend JavaScript.
- **Third-Party Processing:** Your chat messages are sent to **Groq** (or your chosen AI provider) to generate replies, and to `/api/tts` when voice playback is enabled.

---

## 📁 Project Structure

```text
Selvi/
├── api/
│   ├── chat.py          # Vercel Python serverless proxy (Groq + rate limit + Google Client ID)
│   └── tts.py           # Vercel Python serverless TTS endpoint (edge-tts / SwaraNeural)
├── assets/
│   └── intro-1..4.mp3   # Pre-generated Swara intro audio clips
├── index.html           # Landing stage, Floating Orb workspace, drawers & Command Palette
├── style.css            # Dual-theme styling, animations & responsive mobile layout
├── script.js            # Chat streaming, TTS pipeline, Markdown + ▶ Preview, Google Sign-In
├── dev_server.py        # Local Python dev server (static + /api/chat + /api/tts)
├── requirements.txt     # Python dependencies (edge-tts)
└── .env.example         # Example environment variables
```

---

## 🚀 Run Locally

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```
2. **Configure `.env`** (copy `.env.example` to `.env`):
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   GOOGLE_CLIENT_ID=your_google_oauth_client_id_here
   ```
3. **Start the local dev server:**
   ```bash
   python dev_server.py
   ```
   Open `http://127.0.0.1:8000` in your browser.

---

## ☁️ Deploy to Vercel

1. Import the repository on Vercel with **Application Preset: `Other`**.
2. Add `GROQ_API_KEY` (and optionally `GOOGLE_CLIENT_ID`) under **Project Settings → Environment Variables**.
3. Deploy — Vercel serves the static frontend and automatically builds `api/chat.py` and `api/tts.py` as Python serverless functions.
