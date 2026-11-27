<div align="center">

# 🔥 SELVI

### A little spark of intelligence, right in your browser.

A fast, voice-enabled AI chat app with a dark, ember-inspired interface, powered by Groq.

<img src="./lava-lamp-like-s-0ssb74egkgtyn6ij-removebg-preview.png" alt="Selvi logo" width="150">

![HTML](https://img.shields.io/badge/HTML-structure-orange?style=for-the-badge&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-visuals-blue?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-interactive-yellow?style=for-the-badge&logo=javascript&logoColor=black)
![Groq](https://img.shields.io/badge/AI-Groq-f55036?style=for-the-badge)

</div>

---

## ✨ About Selvi

Selvi is a browser-based AI chat app built with HTML, CSS, and vanilla JavaScript. It sends chat requests directly to Groq and uses your browser’s speech features to read replies aloud.

The interface is designed to feel lively and focused: glowing ember colors, animated particles, a moving orb, quick-start prompts, and a chat layout that adapts to smaller screens.

## 🌟 Features

- **Fast AI conversations** through the Groq Chat Completions API
- **Two GPT-OSS model options:**
  - GPT-OSS 120B — `openai/gpt-oss-120b`
  - GPT-OSS 20B — `openai/gpt-oss-20b`
- **Text-to-speech playback** with the voices available in your browser and on your device
- **Ava-first voice selection:** Selvi prefers Microsoft Ava when the browser makes that voice available, then tries other natural-sounding English voices
- **Voice controls** to turn speech on or off and stop playback
- **Conversation controls** to start a new chat and clear the current conversation
- **Quick prompts** to help start a conversation
- **Animated interface** with a particle background, custom cursor, and glowing orb
- **Responsive layout** that adjusts for smaller screens
- **No build step or backend required**

## 🧰 Built with

- **HTML** for the app structure
- **CSS** for the layout, responsive styling, and animations
- **Vanilla JavaScript** for chat, model selection, and voice playback
- **Groq API** for AI responses
- **Web Speech API** for browser-based text-to-speech

## 📁 Project structure

```text
Selvi/
├── index.html
├── script.js
├── style.css
└── lava-lamp-like-s-0ssb74egkgtyn6ij-removebg-preview.png
```

- `index.html` — the main page and chat interface
- `style.css` — visual design, animations, and mobile layout
- `script.js` — chat requests, model switching, API-key entry, and speech playback
- `lava-lamp-like-s-0ssb74egkgtyn6ij-removebg-preview.png` — Selvi’s visual asset

## 🚀 Run Selvi

### 1. Get a Groq API key

Create a key in the [Groq Console](https://console.groq.com/keys). Keep it private.

### 2. Open the app

Download or clone this repository, then open `index.html` in a modern browser. Selvi will show a setup screen where you can paste your Groq API key.

If opening the file directly causes a browser request error, open the project with a local static preview tool such as VS Code Live Server.

### 3. Start chatting

Choose a model from the sidebar, type a message, and press **Enter** to send it. Use **Shift + Enter** to add a new line. Try one of the suggested prompts to get started.

Use the voice controls to turn spoken replies on or off, or stop speech that is already playing. Select **New Conversation** to clear the current chat and start fresh.

## 🌐 Publish with GitHub Pages

1. Push the project files to a GitHub repository.
2. Open the repository’s **Settings → Pages**.
3. Choose the branch and root folder that contain `index.html`.
4. Save the settings and open the published page when GitHub Pages provides its link.

Each person using the published site must enter their own Groq API key.

## 🔐 API key and privacy

Selvi does **not** include an API key in the project files or save the key after the page session. The key stays in the page’s memory while Selvi is open and is sent directly from the browser to Groq.

Because the request runs in the browser, the key can be inspected by someone using that page. A public GitHub Pages deployment should ask each visitor for their own key; do not put your personal key in the repository or share it with visitors.

If a key was previously hard-coded into a public or shared copy, revoke it and create a new one.

## 🗣️ About voice playback

Selvi uses the voices exposed by the current browser and device. It tries Microsoft Ava first when available, then other English natural-sounding voices. If Ava does not appear in the browser’s voice list, Selvi uses an available fallback voice.

Voice availability and sound can differ between browsers and devices. The text-to-speech feature reads replies aloud; it does not record microphone audio.

## 🧯 Troubleshooting

- **The chat does not respond:** Check your internet connection and make sure the API key is valid.
- **The browser reports a request error:** Try opening the page through a local static preview tool rather than directly from a file.
- **Ava is not selected:** Your browser may not expose Ava to web apps. Selvi will use another available voice.
- **The voice sounds different on another device:** Speech voices are provided by the browser and operating system, so the available options vary.
- **The key prompt appears again:** The key is kept only in memory for the current page session. Reloading or closing the page clears it.

---

<div align="center">

### Selvi — think fast, speak naturally. 🔥

</div>
