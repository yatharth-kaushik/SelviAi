// ===== In-Memory State Only (Zero Browser Storage for Confidential Data) =====
let apiKey = '';
let hasServerKey = false;
let serverCheckDone = false;
let userProfile = null; // { name, firstName, email, picture }
let hist = [];          // [{ role, content, display }]
let loading = false;
let isSpeaking = false;
let liveCall = false;
let attachment = null;  // { type: 'text'|'image', name, content }

const PROVIDERS = {
  groq: {
    label: 'Groq',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    keyUrl: 'https://console.groq.com/keys',
    placeholder: 'gsk_...',
    visionModel: 'meta-llama/llama-4-scout-17b-instruct',
    models: {
      'GPT-OSS 120B': 'openai/gpt-oss-120b',
      'GPT-OSS 20B': 'openai/gpt-oss-20b',
      'Llama 3.3 70B': 'llama-3.3-70b-versatile',
      'Llama 3.1 8B Instant': 'llama-3.1-8b-instant',
    },
  },
  openai: {
    label: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    keyUrl: 'https://platform.openai.com/api-keys',
    placeholder: 'sk-...',
    visionModel: 'gpt-4o-mini',
    models: {
      'GPT-4o Mini': 'gpt-4o-mini',
      'GPT-4o': 'gpt-4o',
      'o4-mini': 'o4-mini',
    },
  },
  gemini: {
    label: 'Gemini',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    keyUrl: 'https://aistudio.google.com/apikey',
    placeholder: 'AIza...',
    visionModel: 'gemini-2.5-flash',
    models: {
      'Gemini 2.5 Flash': 'gemini-2.5-flash',
      'Gemini 2.5 Pro': 'gemini-2.5-pro',
    },
  },
};

let activeProvider = 'groq';
let selectedModel = 'GPT-OSS 120B';

function detectProviderFromKey(key) {
  if (/^gsk_/i.test(key)) return 'groq';
  if (/^AIza/i.test(key)) return 'gemini';
  if (/^sk-/i.test(key)) return 'openai';
  return null;
}

function setActiveProvider(prov) {
  if (!PROVIDERS[prov]) return;
  activeProvider = prov;
  const modelKeys = Object.keys(PROVIDERS[prov].models);
  if (!PROVIDERS[prov].models[selectedModel]) {
    selectedModel = modelKeys[0];
  }
  const mchip = document.getElementById('mchip');
  if (mchip) mchip.textContent = selectedModel;
  const msc = document.getElementById('msc-name');
  if (msc) msc.textContent = selectedModel;
  updateGreeting();
}

const VOICES = [
  { id: 'hi-IN-SwaraNeural', label: 'Swara (Hindi + English · Default)' },
  { id: 'en-US-AvaMultilingualNeural', label: 'Ava Multilingual (Warm Hi+En)' },
  { id: 'en-US-EmmaMultilingualNeural', label: 'Emma Multilingual (Cheerful Hi+En)' },
  { id: 'en-IN-NeerjaExpressiveNeural', label: 'Neerja Expressive (Indian English)' },
  { id: 'hi-IN-MadhurNeural', label: 'Madhur (Hindi Male)' },
];

const PERSONAS = [
  {
    name: 'Selvi Default (Sharp & Warm)',
    desc: 'Balanced, honest, concise bilingual friend.',
    prompt: 'You are Selvi, a sharp, warm, and honest AI assistant. Never fabricate facts. Say "I\'m not confident — please verify" when unsure. Be concise, clear, and helpful.',
  },
  {
    name: 'Hinglish Dost',
    desc: 'Natural Hindi + English conversational buddy.',
    prompt: 'You are Selvi, a friendly and smart AI companion who speaks naturally in Hinglish (Hindi + English). Keep replies warm, practical, and easy to understand.',
  },
  {
    name: 'Code Architect',
    desc: 'Clean debugging, refactoring, and system design.',
    prompt: 'You are Selvi, a senior software architect. Give clean, production-ready code, spot edge cases immediately, and explain fixes concisely.',
  },
  {
    name: 'Study Tutor',
    desc: 'Step-by-step explanations with simple analogies.',
    prompt: 'You are Selvi, a patient tutor. Break down complex concepts into simple intuition, step-by-step examples, and quick checks.',
  },
];

const SLASH_CMDS = [
  { cmd: '/hindi', desc: 'Reply in clean Hindi (Devanagari)', prefix: 'Reply in clear, natural Hindi (Devanagari script): ' },
  { cmd: '/hinglish', desc: 'Reply in natural Hinglish', prefix: 'Reply in natural Hinglish (Hindi + English): ' },
  { cmd: '/explain', desc: 'Explain simply with examples', prefix: 'Explain this clearly with a simple example: ' },
  { cmd: '/fix', desc: 'Debug and fix this code', prefix: 'Find the bug and fix this cleanly: ' },
  { cmd: '/roast', desc: 'Honest, funny code critique', prefix: 'Roast this code honestly with helpful improvements: ' },
  { cmd: '/summarize', desc: 'Summarize into key bullets', prefix: 'Summarize this into crisp bullet points: ' },
];

const settings = {
  voice: 'hi-IN-SwaraNeural',
  rate: '+0%',
  autoSpeak: true,
  hindiScript: 'auto', // 'auto' | 'devanagari' | 'hinglish'
  systemPrompt: PERSONAS[0].prompt,
  googleClientId: '',
};

// ===== 3D Glass S Orb Mounting =====
let orbUid = 0;
function createOrbHtml() {
  const id = ++orbUid;
  return `
    <div class="orb-aura"></div>
    <svg viewBox="10 18 240 220" class="orb-svg" aria-hidden="true">
      <defs>
        <radialGradient id="orbShellGrad-${id}" cx="45%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.95"/>
          <stop offset="28%" stop-color="#6366f1" stop-opacity="0.92"/>
          <stop offset="62%" stop-color="#1e1b4b" stop-opacity="0.98"/>
          <stop offset="86%" stop-color="#701a75" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="#c084fc" stop-opacity="0.88"/>
        </radialGradient>
        <linearGradient id="sGlyphGrad-${id}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#fce7f3"/>
          <stop offset="100%" stop-color="#f472b6"/>
        </linearGradient>
        <linearGradient id="orbRingA-${id}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
          <stop offset="50%" stop-color="#a5b4fc" stop-opacity="0.8"/>
          <stop offset="100%" stop-color="#f472b6" stop-opacity="0.5"/>
        </linearGradient>
        <radialGradient id="orbPearl-${id}" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#e0e7ff"/>
          <stop offset="100%" stop-color="#4f46e5"/>
        </radialGradient>
        <clipPath id="orbClip-${id}">
          <circle cx="130" cy="124" r="68"/>
        </clipPath>
        <filter id="orbGlow-${id}" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      <!-- Concentric Light-Ring Pedestal -->
      <ellipse cx="130" cy="212" rx="78" ry="12" fill="rgba(165,180,252,0.18)" stroke="rgba(255,255,255,0.72)" stroke-width="1.1" filter="url(#orbGlow-${id})"/>
      <ellipse cx="130" cy="208" rx="50" ry="7.5" fill="none" stroke="rgba(244,114,182,0.72)" stroke-width="1"/>

      <!-- Wide Sweeping Back Orbital Rings -->
      <g transform="rotate(-28 130 124)">
        <ellipse cx="130" cy="124" rx="116" ry="38" fill="none" stroke="url(#orbRingA-${id})" stroke-width="1.4" opacity="0.82"/>
      </g>
      <g transform="rotate(42 130 124)">
        <ellipse cx="130" cy="124" rx="112" ry="32" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.2" opacity="0.72"/>
      </g>

      <!-- Spherical Diamond Base -->
      <circle cx="130" cy="124" r="68" fill="url(#orbShellGrad-${id})" stroke="rgba(255,255,255,0.72)" stroke-width="1.5" filter="url(#orbGlow-${id})"/>

      <!-- Geodesic Crystal Facets (Multi-Color Reflections) -->
      <g clip-path="url(#orbClip-${id})" opacity="0.88">
        <polygon points="130,54 88,76 130,92" fill="rgba(147,197,253,0.48)" stroke="rgba(255,255,255,0.35)" stroke-width="0.7"/>
        <polygon points="130,54 172,76 130,92" fill="rgba(224,231,255,0.42)" stroke="rgba(255,255,255,0.4)" stroke-width="0.7"/>
        <polygon points="88,76 62,118 96,120" fill="rgba(192,132,252,0.4)" stroke="rgba(255,255,255,0.32)" stroke-width="0.7"/>
        <polygon points="172,76 198,118 164,120" fill="rgba(56,189,248,0.42)" stroke="rgba(255,255,255,0.35)" stroke-width="0.7"/>
        <polygon points="62,118 82,166 106,150" fill="rgba(244,114,182,0.42)" stroke="rgba(255,255,255,0.28)" stroke-width="0.7"/>
        <polygon points="198,118 178,166 154,150" fill="rgba(129,140,248,0.42)" stroke="rgba(255,255,255,0.28)" stroke-width="0.7"/>
        <polygon points="82,166 130,194 130,164" fill="rgba(232,121,249,0.45)" stroke="rgba(255,255,255,0.3)" stroke-width="0.7"/>
        <polygon points="178,166 130,194 130,164" fill="rgba(165,180,252,0.38)" stroke="rgba(255,255,255,0.3)" stroke-width="0.7"/>
        <polygon points="88,76 130,92 96,120" fill="rgba(99,102,241,0.3)" stroke="rgba(255,255,255,0.25)" stroke-width="0.6"/>
        <polygon points="172,76 130,92 164,120" fill="rgba(96,165,250,0.34)" stroke="rgba(255,255,255,0.28)" stroke-width="0.6"/>
        <!-- Inner Cosmic Starfield -->
        <circle cx="104" cy="108" r="1.4" fill="#ffffff" opacity="0.85"/>
        <circle cx="158" cy="104" r="1.6" fill="#fbcfe8" opacity="0.9"/>
        <circle cx="112" cy="154" r="1.3" fill="#bae6fd" opacity="0.85"/>
        <circle cx="152" cy="150" r="1.5" fill="#ffffff" opacity="0.8"/>
      </g>

      <!-- Pinkish-White Glowing S -->
      <text x="130" y="151" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="700" font-size="82"
            fill="url(#sGlyphGrad-${id})" stroke="rgba(244,114,182,0.65)" stroke-width="1.2" filter="url(#orbGlow-${id})">S</text>

      <!-- Star Flares (Top & Bottom) -->
      <path d="M130,44 L132,53 L141,55 L132,57 L130,66 L128,57 L119,55 L128,53 Z" fill="#ffffff" filter="url(#orbGlow-${id})"/>
      <path d="M130,185 L132,193 L140,195 L132,197 L130,205 L128,197 L120,195 L128,193 Z" fill="#fbcfe8" filter="url(#orbGlow-${id})"/>

      <!-- Front Tilted Shining Rings + Orbiting Pearls -->
      <g transform="rotate(12 130 124)">
        <ellipse cx="130" cy="124" rx="108" ry="29" fill="none" stroke="rgba(255,255,255,0.82)" stroke-width="1.4" filter="url(#orbGlow-${id})"/>
        <circle r="5.2" fill="url(#orbPearl-${id})" filter="url(#orbGlow-${id})">
          <animateMotion dur="7.5s" repeatCount="indefinite" path="M 22,124 A 108,29 0 1,0 238,124 A 108,29 0 1,0 22,124"/>
        </circle>
      </g>
      <g transform="rotate(-28 130 124)">
        <circle r="4.5" fill="url(#orbPearl-${id})" filter="url(#orbGlow-${id})">
          <animateMotion dur="11s" repeatCount="indefinite" path="M 246,124 A 116,38 0 1,1 14,124 A 116,38 0 1,1 246,124"/>
        </circle>
      </g>
    </svg>
  `;
}

function mountOrbs() {
  document.querySelectorAll('[data-orb-slot]').forEach(slot => {
    slot.innerHTML = createOrbHtml();
  });
}

function setOrbState(state) {
  document.body.classList.remove('state-idle', 'state-thinking', 'state-speaking');
  document.body.classList.add(`state-${state}`);
  const eq = document.getElementById('orb-eq');
  const lbl = document.getElementById('orb-state-lbl');
  if (eq) eq.hidden = state !== 'speaking';
  if (lbl) {
    lbl.textContent =
      state === 'thinking' ? 'THINKING…' :
      state === 'speaking' ? `SPEAKING · ${settings.voice.split('-')[2] || 'SWARA'}` :
      'READY';
  }
}

// ===== Theme & Navigation =====
function toggleTheme() {
  const isLight = document.body.classList.toggle('theme-light');
  document.body.classList.toggle('theme-dark', !isLight);
  document.querySelectorAll('.theme-ico').forEach(el => {
    el.textContent = isLight ? '☀' : '🌙';
  });
  updateGreeting();
}

async function checkServerKey() {
  try {
    const res = await fetch('/api/chat', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      hasServerKey = Boolean(data?.configured);
      if (data?.googleClientId && !settings.googleClientId) {
        settings.googleClientId = data.googleClientId;
      }
    }
  } catch (_) {
    hasServerKey = false;
  } finally {
    serverCheckDone = true;
  }
}

async function enterApp() {
  stopIntroAudio();
  document.getElementById('landing').hidden = true;
  document.getElementById('app').hidden = false;
  if (!serverCheckDone) await checkServerKey();
  if (!apiKey && !hasServerKey) setupKeyGate();
  else document.getElementById('ui')?.focus();
}

function backToLanding() {
  stopSpeech();
  document.getElementById('app').hidden = true;
  document.getElementById('landing').hidden = false;
}

function toggleMobileRail(open) {
  document.getElementById('rail')?.classList.toggle('open', open);
  document.getElementById('rail-backdrop')?.classList.toggle('open', open);
}

function updateGreeting() {
  const title = document.getElementById('wlc-title');
  const sub = document.getElementById('wlc-sub');
  const badge = document.getElementById('user-badge');
  const railImg = document.getElementById('rail-user-img');
  const railTxt = document.getElementById('rail-user-txt');
  const name = userProfile?.firstName;
  const provName = PROVIDERS[activeProvider]?.label || 'Groq';

  if (badge) badge.textContent = `${provName} · Online`;
  if (railImg && railTxt) {
    if (userProfile?.picture) {
      railImg.src = userProfile.picture;
      railImg.hidden = false;
      railTxt.hidden = true;
    } else if (name) {
      railImg.hidden = true;
      railTxt.hidden = false;
      railTxt.textContent = name.charAt(0).toUpperCase();
    } else {
      railImg.hidden = true;
      railTxt.hidden = false;
      railTxt.textContent = 'ΨK';
    }
  }
  if (!title || !sub) return;

  title.textContent = 'Selvi';
  sub.textContent = name ? `Welcome, ${name} — Your AI companion powered by ${provName}` : `Your AI companion powered by ${provName}`;
}

function cycleModel() {
  const models = PROVIDERS[activeProvider].models;
  const keys = Object.keys(models);
  selectModel(keys[(keys.indexOf(selectedModel) + 1) % keys.length]);
}

function selectModel(name) {
  if (!PROVIDERS[activeProvider].models[name]) return;
  selectedModel = name;
  const mchip = document.getElementById('mchip');
  if (mchip) mchip.textContent = name;
  const msc = document.getElementById('msc-name');
  if (msc) msc.textContent = name;
  renderModelMenu();
  closeModelMenu();
}

function renderModelMenu() {
  const menu = document.getElementById('model-menu');
  if (!menu) return;
  const models = Object.keys(PROVIDERS[activeProvider].models);
  menu.innerHTML = models.map(m => `
    <button type="button" class="model-opt ${m === selectedModel ? 'active' : ''}" onclick="selectModel('${m}')">
      <span>${escapeHtml(m)}</span>
      <span class="model-opt-tag">${m === selectedModel ? '✓' : PROVIDERS[activeProvider].label}</span>
    </button>`).join('');
}

function toggleModelMenu(ev) {
  ev?.stopPropagation();
  const menu = document.getElementById('model-menu');
  if (!menu) return;
  if (menu.hidden) {
    renderModelMenu();
    menu.hidden = false;
  } else {
    menu.hidden = true;
  }
}

function closeModelMenu() {
  const menu = document.getElementById('model-menu');
  if (menu) menu.hidden = true;
}

// ===== Bilingual Neural TTS (/api/tts + Web Audio Reactivity + Fallback) =====
let currentAudio = null;
let audioCtx = null;
let analyser = null;
let rafId = null;
let speakToken = 0;
let ttsAbort = null;

function cleanForSpeech(t) {
  return t
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|www\.)[^\s)]+\)/g, '$1')
    .replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\uFE0F\u200D]/gu, '')
    .replace(/^\s*(?:[-*+•▪◦]|\d+[.)])\s+/gm, '')
    .replace(/[\u2010-\u2015\u2212]+/g, ' ')
    .replace(/[*_#~>|\\•▪◦→←↑↓✓✕⚠✦◈⊙✧]+/g, ' ')
    .replace(/\.{2,}/g, '.')
    .replace(/!{2,}/g, '!')
    .replace(/\?{2,}/g, '?')
    .replace(/\b([A-Z]{4,})\b/g, (_, w) => /^(HTML|HTTP|HTTPS|JSON|CORS|WASM|CUDA)$/.test(w) ? w : w[0] + w.slice(1).toLowerCase())
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function unlockAudioContext() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  } catch (_) {}
}

function startAudioVisualizer(audioEl) {
  try {
    if (!audioCtx || audioCtx.state !== 'running') {
      document.documentElement.style.setProperty('--audio-level', '0.42');
      return;
    }
    const src = audioCtx.createMediaElementSource(audioEl);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    src.connect(analyser);
    analyser.connect(audioCtx.destination);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      if (!isSpeaking) {
        document.documentElement.style.setProperty('--audio-level', '0');
        return;
      }
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const level = Math.min(1, (sum / data.length) / 110);
      document.documentElement.style.setProperty('--audio-level', level.toFixed(3));
      rafId = requestAnimationFrame(tick);
    };
    tick();
  } catch (_) {
    document.documentElement.style.setProperty('--audio-level', '0.42');
  }
}

function onSpeechFinished() {
  isSpeaking = false;
  cancelAnimationFrame(rafId);
  document.documentElement.style.setProperty('--audio-level', '0');
  setOrbState(loading ? 'thinking' : 'idle');
  if (liveCall && !loading) {
    setTimeout(() => startMic(), 300);
  }
}

function hinglishToDevanagariForTTS(t) {
  // Always fix brand & contraction pronunciation for Swara TTS
  t = t.replace(/\blet['’]s\b/gi, 'lets').replace(/\bselvi\b/gi, 'सैल्वी');
  // Context-aware Hinglish -> Devanagari ONLY for TTS pronunciation (screen text stays untouched)
  const isHinglish = /\b(hoon|hain|hai|nahi|nhi|kya|kyu|kaise|karna|karni|karne|kiya|jata|raha|rahi|rahe|mujhe|aapko|tumhe|chahiye|bilkul|bahut|samajh|batao|dekho|aise|jaise|waise|usk[oe]|isk[oe]|apne|saath)\b/i.test(t);
  if (!isHinglish) return t;

  const map = {
    main: 'मैं', mein: 'में',
    hai: 'है', hain: 'हैं', hoon: 'हूँ', hun: 'हूँ', ho: 'हो',
    tha: 'था', thi: 'थी',
    nahi: 'नहीं', nhi: 'नहीं', naa: 'ना',
    kya: 'क्या', kyu: 'क्यूँ', kyun: 'क्यूँ', kaise: 'कैसे', kab: 'कब', kaha: 'कहाँ', kahan: 'कहाँ',
    aur: 'और', bhi: 'भी',
    ko: 'को', ka: 'का', ki: 'की', ke: 'के', liye: 'लिए',
    toh: 'तो',
    yeh: 'यह', wo: 'वो', woh: 'वह',
    iss: 'इस', uss: 'उस', usko: 'उसको', uske: 'उसके', uski: 'उसकी', usse: 'उसे', usey: 'उसे', isko: 'इसको', iske: 'इसके', iski: 'इसकी', isse: 'इसे',
    jab: 'जब', tab: 'तब', ab: 'अब', sab: 'सब', kuch: 'कुछ', bahut: 'बहुत', bhaut: 'बहुत', bohot: 'बहुत',
    kar: 'कर', kr: 'कर', karna: 'करना', karni: 'करनी', karne: 'करने', karta: 'करता', karti: 'करती', karte: 'करते', kiya: 'किया',
    hota: 'होता', hoti: 'होती', hote: 'होते', hua: 'हुआ', hui: 'हुई', hue: 'हुए',
    raha: 'रहा', rahi: 'रही', rahe: 'रहे', gaya: 'गया', gayi: 'गयी', gaye: 'गये',
    jata: 'जाता', jati: 'जाती', jate: 'जाते', aata: 'आता', aati: 'आती', aate: 'आते',
    sakta: 'सकता', sakti: 'सकती', sakte: 'सकते', skta: 'सकता', skti: 'सकती', skte: 'सकते',
    chahiye: 'चाहिए', wala: 'वाला', wali: 'वाली', wale: 'वाले',
    lagta: 'लगता', lagti: 'लगती', lagte: 'लगते', lge: 'लगे',
    mujhe: 'मुझे', tujhe: 'तुझे', hum: 'हम', aap: 'आप', aapko: 'आपको', tum: 'तुम', tumhe: 'तुम्हें',
    mera: 'मेरा', meri: 'मेरी', mere: 'मेरे', tera: 'तेरा', teri: 'तेरी', tere: 'तेरे',
    apna: 'अपना', apni: 'अपनी', apne: 'अपने', unka: 'उनका', unki: 'उनकी', unke: 'उनके',
    pehle: 'पहले', baad: 'बाद', saath: 'साथ', bilkul: 'बिल्कुल', achha: 'अच्छा', acha: 'अच्छा',
    theek: 'ठीक', thik: 'ठीक', zyada: 'ज़्यादा', jyada: 'ज़्यादा', kam: 'कम', thoda: 'थोड़ा', thodi: 'थोड़ी',
    aise: 'ऐसे', jaise: 'जैसे', waise: 'वैसे', dekho: 'देखो', batao: 'बताओ', btao: 'बताओ', samjho: 'समझो',
    ek: 'एक', sirf: 'सिर्फ़', bas: 'बस', bss: 'बस',
    umeed: 'उम्मीद', tarike: 'तरीके', tareeke: 'तरीके', baare: 'बारे', puchna: 'पूछना',
  };

  return t
    .replace(/\buse\s+(kiya|karke|karna|karte|hote|hoti|hota|kare|karo)\b/gi, 'यूज़ $1')
    .replace(/\b(rahe|gaye|aaye|karte|hote|hue|nahi|nhi|bhi|hum|aap|woh|wo|log|sab)\s+the\b/gi, '$1 थे')
    .replace(/\bis\s+(ka|ki|ke|ko|se|mein|par|baat|tarah|liye|waqt|jagah|baare)\b/gi, 'इस $1')
    .replace(/\b([A-Za-z]+)\b/g, (word) => {
      if (/^[A-Z]{2,}$/.test(word)) return word;
      const low = word.toLowerCase();
      return map[low] || word;
    });
}

async function speak(text, force = false, onAudioStart = null) {
  if (!force && !settings.autoSpeak) {
    onAudioStart?.();
    return;
  }
  unlockAudioContext();
  const plain = hinglishToDevanagariForTTS(cleanForSpeech(text));
  if (!plain) {
    onAudioStart?.();
    return;
  }

  stopSpeech(true);
  const myToken = ++speakToken;
  ttsAbort = new AbortController();
  isSpeaking = true;
  setOrbState('thinking');

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: plain.slice(0, 2400), voice: settings.voice, rate: settings.rate }),
      signal: ttsAbort.signal,
    });
    if (myToken !== speakToken || (!force && !settings.autoSpeak)) {
      onAudioStart?.();
      return;
    }
    if (!res.ok) throw new Error('TTS endpoint unavailable');
    const blob = await res.blob();
    if (myToken !== speakToken || (!force && !settings.autoSpeak)) {
      onAudioStart?.();
      return;
    }
    const url = URL.createObjectURL(blob);
    currentAudio = new Audio(url);
    startAudioVisualizer(currentAudio);
    let started = false;
    const markSpeaking = () => {
      if (started || myToken !== speakToken) return;
      started = true;
      setOrbState('speaking');
      onAudioStart?.();
    };
    currentAudio.onplaying = markSpeaking;
    currentAudio.onended = () => {
      URL.revokeObjectURL(url);
      currentAudio = null;
      if (myToken === speakToken) onSpeechFinished();
    };
    currentAudio.onerror = () => {
      URL.revokeObjectURL(url);
      currentAudio = null;
      if (myToken === speakToken) fallbackBrowserSpeak(plain, started ? null : onAudioStart);
    };
    await currentAudio.play();
    markSpeaking();
  } catch (err) {
    if (err?.name === 'AbortError' || myToken !== speakToken) {
      onAudioStart?.();
      return;
    }
    fallbackBrowserSpeak(plain, onAudioStart);
  }
}

function fallbackBrowserSpeak(plain, onAudioStart = null) {
  const syn = window.speechSynthesis;
  if (!syn) { onAudioStart?.(); onSpeechFinished(); return; }
  syn.cancel();
  const hasHindi = /[\u0900-\u097F]/.test(plain);
  const voices = syn.getVoices();
  const pick =
    voices.find(v => hasHindi ? /swara|lekha|hi[-_]?in|hindi/i.test(v.name + v.lang) : /ava|aria|neerja|google us/i.test(v.name)) ||
    voices.find(v => /en/i.test(v.lang)) ||
    voices[0];

  const ut = new SpeechSynthesisUtterance(plain);
  if (pick) ut.voice = pick;
  ut.lang = hasHindi ? 'hi-IN' : 'en-IN';
  ut.rate = settings.rate === '+15%' ? 1.15 : settings.rate === '-10%' ? 0.9 : 1.0;
  let started = false;
  const markStarted = () => {
    if (started) return;
    started = true;
    setOrbState('speaking');
    onAudioStart?.();
  };
  ut.onstart = markStarted;
  ut.onend = onSpeechFinished;
  ut.onerror = () => { markStarted(); onSpeechFinished(); };
  document.documentElement.style.setProperty('--audio-level', '0.45');
  syn.speak(ut);
  setTimeout(markStarted, 250);
}

function stopSpeech(silent = false) {
  speakToken++;
  try { ttsAbort?.abort(); } catch (_) {}
  ttsAbort = null;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
  window.speechSynthesis?.cancel();
  isSpeaking = false;
  cancelAnimationFrame(rafId);
  document.documentElement.style.setProperty('--audio-level', '0');
  if (!silent) setOrbState(loading ? 'thinking' : 'idle');
}

function toggleVoice() {
  settings.autoSpeak = !settings.autoSpeak;
  const btn = document.getElementById('vbtn');
  btn.classList.toggle('active', settings.autoSpeak);
  const lbl = btn.querySelector('span');
  if (lbl) lbl.textContent = settings.autoSpeak ? 'Voice' : 'Muted';
  if (!settings.autoSpeak) stopSpeech();
}

function toggleLiveCall() {
  liveCall = !liveCall;
  const btn = document.getElementById('live-btn');
  btn.classList.toggle('live-on', liveCall);
  btn.textContent = liveCall ? 'Live ON' : 'Live';
  if (liveCall) {
    settings.autoSpeak = true;
    const vbtn = document.getElementById('vbtn');
    vbtn.classList.add('active');
    const lbl = vbtn.querySelector('span');
    if (lbl) lbl.textContent = 'Voice';
    startMic();
  } else {
    stopMic();
  }
}

// ===== Mic Voice Input (Web SpeechRecognition) =====
let recognition = null;
let micActive = false;

function toggleMic() {
  if (micActive) stopMic();
  else startMic();
}

function startMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    addSystemNotice('Voice input is not supported in this browser (try Chrome or Edge).');
    return;
  }
  stopSpeech(true);
  recognition = new SR();
  recognition.lang = 'en-IN';
  recognition.interimResults = true;
  recognition.continuous = false;

  const ui = document.getElementById('ui');
  micActive = true;
  setMicUI(true);

  recognition.onresult = (ev) => {
    let transcript = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      transcript += ev.results[i][0].transcript;
    }
    ui.value = transcript;
    ar(ui);
    if (ev.results[ev.results.length - 1].isFinal && transcript.trim()) {
      stopMic();
      send();
    }
  };
  recognition.onerror = () => stopMic();
  recognition.onend = () => {
    micActive = false;
    setMicUI(false);
  };
  recognition.start();
}

function stopMic() {
  micActive = false;
  setMicUI(false);
  try { recognition?.stop(); } catch (_) {}
}

function setMicUI(on) {
  document.getElementById('mic-btn')?.classList.toggle('recording', on);
  document.getElementById('mic-float-btn')?.classList.toggle('recording', on);
}

// ===== Rich Markdown + Code Copy + Live HTML Preview =====
function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderMarkdown(raw) {
  const codeBlocks = [];
  let text = raw.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push({ lang: lang || 'text', code: code.replace(/\n$/, '') });
    return `@@CODEBLOCK_${idx}@@`;
  });

  text = escapeHtml(text)
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/^(?:-|\*) (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m}</ul>`)
    .replace(/\n{2,}/g, '</p><p>')
    .replace(/\n/g, '<br>');

  text = `<p>${text}</p>`.replace(/<p><\/p>/g, '');

  text = text.replace(/@@CODEBLOCK_(\d+)@@/g, (_, idx) => {
    const blk = codeBlocks[Number(idx)];
    const canPreview = /^(html|htm|svg)$/i.test(blk.lang);
    const previewBtn = canPreview
      ? `<button type="button" class="code-btn" onclick="toggleCodePreview(this)">▶ Preview</button>`
      : '';
    return `
      <div class="code-wrap">
        <div class="code-head">
          <span>${escapeHtml(blk.lang)}</span>
          <div class="code-btns">
            ${previewBtn}
            <button type="button" class="code-btn" onclick="copyCodeBlock(this)">Copy</button>
          </div>
        </div>
        <pre><code>${escapeHtml(blk.code)}</code></pre>
      </div>`;
  });

  return text;
}

function copyCodeBlock(btn) {
  const code = btn.closest('.code-wrap')?.querySelector('code')?.textContent || '';
  navigator.clipboard?.writeText(code);
  const old = btn.textContent;
  btn.textContent = 'Copied!';
  setTimeout(() => { btn.textContent = old; }, 1400);
}

function toggleCodePreview(btn) {
  const wrap = btn.closest('.code-wrap');
  const existing = wrap.querySelector('.code-preview-frame');
  if (existing) {
    existing.remove();
    btn.textContent = '▶ Preview';
    return;
  }
  const code = wrap.querySelector('code')?.textContent || '';
  const frame = document.createElement('iframe');
  frame.className = 'code-preview-frame';
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.srcdoc = code;
  wrap.appendChild(frame);
  btn.textContent = '✕ Close';
}

// ===== Chat & Groq Streaming =====
function hideWelcomeShowOrb() {
  const wlc = document.getElementById('wlc');
  if (wlc) wlc.remove();
  const bar = document.getElementById('active-orb-bar');
  if (bar) bar.hidden = false;
}

function addUserMsg(text) {
  hideWelcomeShowOrb();
  const ci = document.getElementById('ci');
  const d = document.createElement('div');
  d.className = 'msg user';
  d.innerHTML = `<div class="ubub">${escapeHtml(text).replace(/\n/g, '<br>')}</div>`;
  ci.appendChild(d);
  scrollB();
}

function createAiBubble() {
  hideWelcomeShowOrb();
  const ci = document.getElementById('ci');
  const ts = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const d = document.createElement('div');
  d.className = 'msg ai';
  d.innerHTML = `
    <div class="aav">S</div>
    <div class="ab">
      <div class="am"><span class="an">SELVI</span><span class="ts">${ts}</span></div>
      <div class="abub"><div class="tdots"><i></i><i></i><i></i></div></div>
      <div class="msg-actions" hidden>
        <button type="button" class="mact-btn copy-msg-btn">📋 Copy</button>
        <button type="button" class="mact-btn speak-msg-btn">🔊 Replay</button>
      </div>
    </div>`;
  ci.appendChild(d);
  scrollB();
  return d;
}

function addSystemNotice(msg) {
  const bubble = createAiBubble();
  bubble.querySelector('.abub').innerHTML = renderMarkdown(msg);
}

function buildSystemPrompt() {
  let sys = settings.systemPrompt;
  if (settings.hindiScript === 'devanagari') {
    sys += '\nWhen replying in Hindi, write Hindi words in clean Devanagari script.';
  } else {
    sys += '\nIf the user writes in Hindi or Hinglish, reply in natural conversational Romanized Hinglish on screen (do not use Devanagari script unless the user explicitly asks for it).';
  }
  if (userProfile?.firstName) {
    sys += `\nThe user's name is ${userProfile.firstName}.`;
  }
  return sys;
}

async function send() {
  if (loading) return;
  if (!serverCheckDone) await checkServerKey();
  if (!apiKey && !hasServerKey) { setupKeyGate(); return; }
  unlockAudioContext();

  const ui = document.getElementById('ui');
  let text = ui.value.trim();
  if (!text && !attachment) return;

  // Apply slash prefix if present
  for (const sc of SLASH_CMDS) {
    if (text.startsWith(sc.cmd + ' ') || text === sc.cmd) {
      text = sc.prefix + text.slice(sc.cmd.length).trim();
      break;
    }
  }

  let userDisplay = text || `[Attached: ${attachment.name}]`;
  let apiUserContent = text;

  if (attachment?.type === 'text') {
    apiUserContent = `${text}\n\n[Attached File: ${attachment.name}]\n\`\`\`\n${attachment.content.slice(0, 12000)}\n\`\`\``;
    userDisplay = `${text ? text + '\n' : ''}📎 ${attachment.name}`;
  } else if (attachment?.type === 'image') {
    apiUserContent = [
      { type: 'text', text: text || 'Please analyze this image.' },
      { type: 'image_url', image_url: { url: attachment.content } },
    ];
    userDisplay = `${text ? text + '\n' : ''}🖼️ ${attachment.name}`;
  }

  const hadImage = attachment?.type === 'image';
  clearAttachment();
  ui.value = '';
  ar(ui);
  hideSlashMenu();

  addUserMsg(userDisplay);
  loading = true;
  document.getElementById('sb2').disabled = true;
  setOrbState('thinking');

  const msgEl = createAiBubble();
  const bubEl = msgEl.querySelector('.abub');
  const actionsEl = msgEl.querySelector('.msg-actions');
  let fullReply = '';

  try {
    const messages = [{ role: 'system', content: buildSystemPrompt() }, ...hist, { role: 'user', content: apiUserContent }];
    const provCfg = PROVIDERS[activeProvider];
    const modelId = hadImage ? provCfg.visionModel : provCfg.models[selectedModel];

    const useProxy = hasServerKey && !apiKey && activeProvider === 'groq';
    const endpoint = useProxy ? '/api/chat' : provCfg.endpoint;
    const headers = { 'Content-Type': 'application/json' };
    if (!useProxy) headers['Authorization'] = `Bearer ${apiKey}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: modelId,
        messages,
        temperature: 0.35,
        max_tokens: 2048,
        stream: true,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const msg = err?.error?.message || `HTTP ${res.status}`;
      if (res.status === 401 || res.status === 429 || /rate.?limit|quota|exhausted|invalid.?api.?key/i.test(msg)) {
        if (useProxy) hasServerKey = false;
        apiKey = '';
        setupKeyGate(`API key exhausted or invalid (${msg}). Generate/paste a Groq, OpenAI, or Gemini key to continue.`);
      }
      throw new Error(msg);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const json = JSON.parse(payload);
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) {
            fullReply += delta;
            if (!settings.autoSpeak) {
              bubEl.innerHTML = renderMarkdown(fullReply);
              scrollB();
            }
          }
        } catch (_) {}
      }
    }

    if (!fullReply) fullReply = 'I received an empty response. Please try again.';

    hist.push({ role: 'user', content: typeof apiUserContent === 'string' ? apiUserContent : userDisplay });
    hist.push({ role: 'assistant', content: fullReply });

    const revealReply = () => {
      bubEl.innerHTML = renderMarkdown(fullReply);
      actionsEl.hidden = false;
      actionsEl.querySelector('.copy-msg-btn').onclick = () => {
        navigator.clipboard?.writeText(fullReply);
        const b = actionsEl.querySelector('.copy-msg-btn');
        b.textContent = '✓ Copied';
        setTimeout(() => { b.textContent = '📋 Copy'; }, 1400);
      };
      actionsEl.querySelector('.speak-msg-btn').onclick = () => speak(fullReply, true);
      loading = false;
      document.getElementById('sb2').disabled = false;
      scrollB();
    };

    if (settings.autoSpeak) {
      await speak(fullReply, false, revealReply);
    } else {
      revealReply();
    }
  } catch (err) {
    bubEl.innerHTML = renderMarkdown(`⚠ **Error:** ${err.message}`);
    loading = false;
    document.getElementById('sb2').disabled = false;
    setOrbState('idle');
  }
}

async function polishPrompt() {
  const ui = document.getElementById('ui');
  const raw = ui.value.trim();
  if (!raw || (!apiKey && !hasServerKey)) return;
  ui.disabled = true;
  try {
    const provCfg = PROVIDERS[activeProvider];
    const fastModel = Object.values(provCfg.models)[0];
    const useProxy = hasServerKey && !apiKey && activeProvider === 'groq';
    const endpoint = useProxy ? '/api/chat' : provCfg.endpoint;
    const headers = { 'Content-Type': 'application/json' };
    if (!useProxy) headers['Authorization'] = `Bearer ${apiKey}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: fastModel,
        messages: [
          { role: 'system', content: 'Rewrite the user prompt to be clear, structured, and effective. Return ONLY the improved prompt text.' },
          { role: 'user', content: raw },
        ],
        temperature: 0.3,
        max_tokens: 300,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const polished = data.choices?.[0]?.message?.content?.trim();
      if (polished) {
        ui.value = polished;
        ar(ui);
      }
    }
  } catch (_) {}
  ui.disabled = false;
  ui.focus();
}

function quickPrompt(text) {
  document.getElementById('ui').value = text;
  send();
}

function newChat() {
  stopSpeech();
  hist = [];
  loading = false;
  document.getElementById('active-orb-bar').hidden = true;
  document.getElementById('ci').innerHTML = `
    <div id="wlc">
      <div class="wlc-left">
        <h1 class="wlc-title" id="wlc-title">Welcome Back!</h1>
        <p class="wlc-sub" id="wlc-sub">Ready to explore something amazing?</p>
        <div class="wlc-grid">
          <button class="qcard" onclick="quickPrompt('Help me solve a tricky problem step by step.')"><span class="qico"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></span><span>Solve a Problem</span></button>
          <button class="qcard" onclick="quickPrompt('Give me 5 creative and practical ideas.')"><span class="qico"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.3 1 2.3h6c0-1 .3-1.7 1-2.3A7 7 0 0 0 12 2z"/></svg></span><span>Get Ideas</span></button>
          <button class="qcard" onclick="quickPrompt('Explain a complex concept in simple Hindi and English.')"><span class="qico"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></span><span>Learn Something</span></button>
          <button class="qcard" onclick="quickPrompt('Hey Selvi! Chalo thodi smart baat-cheet karte hain.')"><span class="qico"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></span><span>Just Chat</span></button>
        </div>
      </div>
      <div class="wlc-right">
        <div class="orb-stage orb-lg" data-orb-slot="welcome"></div>
        <div class="light-traits">
          <div class="lt-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>Fast</span></div>
          <div class="lt-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg><span>Intelligent</span></div>
          <div class="lt-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/></svg><span>Limitless</span></div>
        </div>
        <div class="model-status-card" onclick="cycleModel()" title="Click to switch model">
          <div class="msc-top"><span class="msc-label">Current Model</span></div>
          <div class="msc-row"><span class="msc-name" id="msc-name">${selectedModel}</span><span class="msc-chev">▾</span></div>
          <div class="msc-online"><span class="dot-live"></span> Online</div>
        </div>
      </div>
    </div>`;
  mountOrbs();
  updateGreeting();
  setOrbState('idle');
  document.getElementById('sb2').disabled = false;
}

// ===== Attachments & Slash Commands =====
function setupFileAttach() {
  const fi = document.getElementById('file-input');
  fi?.addEventListener('change', () => {
    const file = fi.files?.[0];
    if (!file) return;
    const chip = document.getElementById('att-chip');
    const nameEl = document.getElementById('att-name');
    const reader = new FileReader();
    if (file.type.startsWith('image/')) {
      reader.onload = () => {
        attachment = { type: 'image', name: file.name, content: reader.result };
        nameEl.textContent = `🖼️ ${file.name}`;
        chip.hidden = false;
      };
      reader.readAsDataURL(file);
    } else {
      reader.onload = () => {
        attachment = { type: 'text', name: file.name, content: String(reader.result || '') };
        nameEl.textContent = `📎 ${file.name}`;
        chip.hidden = false;
      };
      reader.readAsText(file);
    }
    fi.value = '';
  });
}

function clearAttachment() {
  attachment = null;
  document.getElementById('att-chip').hidden = true;
}

function onComposerInput(el) {
  ar(el);
  const val = el.value;
  const menu = document.getElementById('slash-menu');
  if (val.startsWith('/') && !val.includes(' ')) {
    const matches = SLASH_CMDS.filter(c => c.cmd.startsWith(val.toLowerCase()));
    if (matches.length) {
      menu.innerHTML = matches.map(m => `
        <button type="button" class="slash-item" onclick="applySlash('${m.cmd}')">
          <span class="slash-cmd">${m.cmd}</span>
          <span>${m.desc}</span>
        </button>`).join('');
      menu.hidden = false;
      return;
    }
  }
  hideSlashMenu();
}

function applySlash(cmd) {
  const ui = document.getElementById('ui');
  ui.value = `${cmd} `;
  hideSlashMenu();
  ui.focus();
}

function hideSlashMenu() {
  document.getElementById('slash-menu').hidden = true;
}

// ===== Export Chat (.md) =====
function exportChatMarkdown() {
  if (!hist.length) {
    addSystemNotice('No messages to export yet.');
    return;
  }
  const md = hist.map(m => `### ${m.role === 'user' ? 'You' : 'Selvi'}\n\n${m.content}`).join('\n\n---\n\n');
  const blob = new Blob([md], { type: 'text/markdown' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `selvi-chat-${Date.now()}.md`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ===== Drawers (Explore & Settings) =====
function openDrawer(kind) {
  const title = document.getElementById('drawer-title');
  const body = document.getElementById('drawer-body');

  if (kind === 'profile') {
    title.textContent = 'Profile';
    const avHtml = userProfile?.picture
      ? `<img class="prof-avatar" src="${escapeHtml(userProfile.picture)}" alt="Avatar"/>`
      : `<div class="prof-initial">${escapeHtml((userProfile?.firstName || 'G').charAt(0).toUpperCase())}</div>`;
    const dispName = userProfile?.name || 'Guest User';
    const dispEmail = userProfile?.email || 'Not signed in';
    body.innerHTML = `
      <div class="prof-card">
        <label class="prof-avatar-wrap" title="Click to change profile photo">
          ${avHtml}
          <span class="prof-cam">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          </span>
          <input type="file" hidden accept="image/*" onchange="updateProfilePhoto(this)"/>
        </label>
        <button type="button" class="auth-guest" onclick="document.querySelector('.prof-avatar-wrap input').click()">Update Profile Photo</button>

        <div class="prof-fields">
          <div class="prof-field">
            <span class="prof-lbl">Name</span>
            <input class="prof-name-input" type="text" value="${escapeHtml(dispName)}" oninput="updateProfileName(this.value)" placeholder="Your name"/>
          </div>
          <div class="prof-field">
            <span class="prof-lbl">Email</span>
            <span class="prof-val">${escapeHtml(dispEmail)}</span>
          </div>
          <div class="prof-field">
            <span class="prof-lbl">Session</span>
            <span class="prof-val">${PROVIDERS[activeProvider].label} · In-Memory Only</span>
          </div>
        </div>
      </div>
      <div class="set-card">
        ${userProfile
          ? `<button class="ghost-btn" onclick="signOutGoogle(); openDrawer('profile');">Sign Out</button>`
          : `<button class="cta-btn lg" onclick="closeDrawer(); triggerGoogleSignIn();">Sign in with Google</button>`}
        <button class="ghost-btn" onclick="openDrawer('settings')">Open Settings</button>
      </div>`;
  } else if (kind === 'explore') {
    title.textContent = 'Explore Personas';
    body.innerHTML = PERSONAS.map((p, i) => `
      <button class="persona-card" onclick="selectPersona(${i})">
        <strong>${p.name}</strong>
        <span>${p.desc}</span>
      </button>`).join('');
  } else {
    title.textContent = 'Settings';
    body.innerHTML = `
      <div class="set-card">
        <span class="set-lbl">Bilingual Voice (Edge-TTS)</span>
        <select class="set-select" onchange="settings.voice=this.value">
          ${VOICES.map(v => `<option value="${v.id}" ${settings.voice === v.id ? 'selected' : ''}>${v.label}</option>`).join('')}
        </select>
        <div class="set-row">
          <span>Speed</span>
          <select class="set-select" style="width:auto" onchange="settings.rate=this.value">
            <option value="-10%" ${settings.rate === '-10%' ? 'selected' : ''}>0.9x</option>
            <option value="+0%" ${settings.rate === '+0%' ? 'selected' : ''}>1.0x (Normal)</option>
            <option value="+15%" ${settings.rate === '+15%' ? 'selected' : ''}>1.15x</option>
            <option value="+25%" ${settings.rate === '+25%' ? 'selected' : ''}>1.25x</option>
          </select>
        </div>
        <div class="set-row">
          <span>Hindi Script</span>
          <select class="set-select" style="width:auto" onchange="settings.hindiScript=this.value">
            <option value="auto" ${settings.hindiScript === 'auto' ? 'selected' : ''}>Auto</option>
            <option value="hinglish" ${settings.hindiScript === 'hinglish' ? 'selected' : ''}>Hinglish</option>
            <option value="devanagari" ${settings.hindiScript === 'devanagari' ? 'selected' : ''}>Devanagari</option>
          </select>
        </div>
      </div>

      <div class="set-card">
        <span class="set-lbl">System Prompt</span>
        <textarea class="set-textarea" oninput="settings.systemPrompt=this.value">${escapeHtml(settings.systemPrompt)}</textarea>
      </div>

      <div class="set-card">
        <span class="set-lbl">AI Provider &amp; Model (Universal)</span>
        <select class="set-select" onchange="setActiveProvider(this.value); openDrawer('settings');">
          ${Object.entries(PROVIDERS).map(([k, p]) => `<option value="${k}" ${activeProvider === k ? 'selected' : ''}>${p.label}</option>`).join('')}
        </select>
        <select class="set-select" onchange="selectedModel=this.value; document.getElementById('mchip').textContent=this.value;">
          ${Object.keys(PROVIDERS[activeProvider].models).map(m => `<option value="${m}" ${selectedModel === m ? 'selected' : ''}>${m}</option>`).join('')}
        </select>
        <button class="ghost-btn" onclick="closeDrawer(); setupKeyGate();">Change / Add API Key</button>
      </div>

      <div class="set-card">
        <span class="set-lbl">Google Account (In-Memory Only)</span>
        <div id="gsi-settings-slot"></div>
        ${userProfile
          ? `<div class="set-row"><span>Signed in as <strong>${escapeHtml(userProfile.name)}</strong></span><button class="ghost-btn" onclick="signOutGoogle()">Sign Out</button></div>`
          : `<button class="ghost-btn" onclick="triggerGoogleSignIn()"><span class="g-badge">G</span> Sign in with Google</button>`}
      </div>`;
  }

  document.getElementById('drawer-backdrop').hidden = false;
  document.getElementById('drawer').hidden = false;
}

function closeDrawer() {
  document.getElementById('drawer-backdrop').hidden = true;
  document.getElementById('drawer').hidden = true;
}

function selectPersona(idx) {
  settings.systemPrompt = PERSONAS[idx].prompt;
  closeDrawer();
  addSystemNotice(`Switched persona to **${PERSONAS[idx].name}**.`);
}

// ===== Google Sign-In (In-Memory Only) =====
function parseJwt(token) {
  const base64Url = token.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(decodeURIComponent(atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')));
}

function handleGoogleCredential(resp) {
  try {
    const p = parseJwt(resp.credential);
    userProfile = {
      name: p.name || 'Friend',
      firstName: (p.given_name || p.name || 'Friend').split(' ')[0],
      email: p.email || '',
      picture: p.picture || '',
    };
    document.getElementById('gsi-modal')?.remove();
    updateGreeting();
    if (!document.getElementById('drawer').hidden) openDrawer('settings');
    enterApp();
  } catch (_) {}
}

function signOutGoogle() {
  userProfile = null;
  try { window.google?.accounts?.id?.disableAutoSelect(); } catch (_) {}
  updateGreeting();
  if (!document.getElementById('drawer').hidden) openDrawer('settings');
}

function updateProfilePhoto(inputEl) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (!userProfile) {
      userProfile = { name: 'Guest User', firstName: 'Guest', email: 'Not signed in', picture: '' };
    }
    userProfile.picture = String(reader.result || '');
    updateGreeting();
    openDrawer('profile');
  };
  reader.readAsDataURL(file);
}

function updateProfileName(val) {
  const trimmed = val.trim();
  if (!userProfile) {
    userProfile = { name: trimmed || 'Guest User', firstName: (trimmed || 'Guest').split(' ')[0], email: 'Not signed in', picture: '' };
  } else {
    userProfile.name = trimmed || 'Guest User';
    userProfile.firstName = (trimmed || 'Guest').split(' ')[0];
  }
  updateGreeting();
}

async function triggerGoogleSignIn() {
  if (!serverCheckDone) await checkServerKey();
  if (!settings.googleClientId) {
    addSystemNotice('Google Client ID is not configured on the server yet.');
    enterApp();
    return;
  }
  if (!window.google?.accounts?.id) {
    enterApp();
    addSystemNotice('Google Sign-In script is still loading — please try again in a moment.');
    return;
  }

  window.google.accounts.id.initialize({
    client_id: settings.googleClientId,
    callback: handleGoogleCredential,
    ux_mode: 'popup',
  });

  // Render an explicit Google Sign-In modal so popup always works reliably even if One Tap is suppressed
  document.getElementById('gsi-modal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'gsi-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:110;display:grid;place-items:center;padding:20px;background:rgba(4,4,14,.78);backdrop-filter:blur(12px)';
  modal.innerHTML = `
    <div style="width:min(100%,380px);padding:28px;border-radius:24px;background:var(--surface-strong);border:1px solid var(--border-strong);box-shadow:var(--shadow);color:var(--text);display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center">
      <div class="brand-star" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center">✦</div>
      <h2 style="font-family:var(--font-serif);font-size:24px;font-weight:700">Sign in to Selvi</h2>
      <p style="font-size:12.5px;color:var(--text-2);line-height:1.5">Your Google profile stays strictly in memory for this tab only — never saved in browser storage.</p>
      <div id="gsi-btn-host" style="min-height:44px;display:grid;place-items:center"></div>
      <button type="button" class="ghost-btn" onclick="document.getElementById('gsi-modal').remove()">Cancel</button>
    </div>`;
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);

  window.google.accounts.id.renderButton(document.getElementById('gsi-btn-host'), {
    theme: document.body.classList.contains('theme-light') ? 'outline' : 'filled_black',
    size: 'large',
    shape: 'pill',
    width: 260,
  });
}

// ===== Command Palette (Ctrl+K) =====
const PALETTE_CMDS = [
  { label: 'Toggle Light / Dark Theme', run: () => toggleTheme() },
  { label: 'Switch Model (120B / 20B)', run: () => cycleModel() },
  { label: 'Toggle Swara Voice', run: () => toggleVoice() },
  { label: 'Toggle Live Voice Call', run: () => toggleLiveCall() },
  { label: 'New Conversation', run: () => newChat() },
  { label: 'Explore Personas', run: () => openDrawer('explore') },
  { label: 'Export Chat (.md)', run: () => exportChatMarkdown() },
  { label: 'Open Settings', run: () => openDrawer('settings') },
];

function openCommandPalette() {
  document.getElementById('cmd-backdrop').hidden = false;
  const inp = document.getElementById('cmd-input');
  inp.value = '';
  filterCommands('');
  inp.focus();
}

function closeCommandPalette() {
  document.getElementById('cmd-backdrop').hidden = true;
}

function filterCommands(q) {
  const list = document.getElementById('cmd-list');
  const items = PALETTE_CMDS.filter(c => c.label.toLowerCase().includes(q.toLowerCase()));
  list.innerHTML = items.map((c, idx) => `
    <button class="cmd-item" onclick="runPaletteCmd(${PALETTE_CMDS.indexOf(c)})">
      <span>${c.label}</span><span class="mono-dim">↵</span>
    </button>`).join('');
}

function runPaletteCmd(idx) {
  closeCommandPalette();
  PALETTE_CMDS[idx]?.run();
}

// ===== Universal API Key Gate (Groq / OpenAI / Gemini — In-Memory Only) =====
function setupKeyGate(reasonMsg = '') {
  document.getElementById('key-gate')?.remove();
  if (!document.getElementById('kg-style')) {
    const style = document.createElement('style');
    style.id = 'kg-style';
    style.textContent = `
      #key-gate{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:20px;background:rgba(4,4,14,.82);backdrop-filter:blur(14px)}
      .kg-card{width:min(100%,460px);padding:30px;border-radius:24px;background:var(--surface-strong);border:1px solid var(--border-strong);box-shadow:var(--shadow);color:var(--text);display:flex;flex-direction:column;gap:12px}
      .kg-title{font-family:var(--font-serif);font-size:26px;font-weight:700}
      .kg-copy{font-size:13px;color:var(--text-2);line-height:1.6}
      .kg-alert{padding:10px 12px;border-radius:12px;background:rgba(244,63,94,.14);border:1px solid rgba(244,63,94,.35);color:#fda4af;font-size:12px;line-height:1.5}
      .kg-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
      .kg-tab{padding:8px;border-radius:10px;border:1px solid var(--border);background:var(--pill-bg);color:var(--text-2);font-size:12px;font-weight:600;cursor:pointer}
      .kg-tab.active{background:var(--accent-grad);color:#fff;border-color:transparent}
      #kg-input{width:100%;height:46px;padding:0 14px;border-radius:12px;border:1px solid var(--border-strong);background:var(--pill-bg);color:var(--text);font-family:var(--font-mono);font-size:13px;outline:none}
      #kg-error{min-height:16px;color:#fb7185;font-size:12px}
      .kg-row{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px}
      .kg-link{color:var(--accent);text-decoration:underline;font-weight:600}
      .kg-note{font-size:11.5px;color:var(--text-2);line-height:1.5}
    `;
    document.head.appendChild(style);
  }

  let gateProvider = activeProvider;
  const gate = document.createElement('div');
  gate.id = 'key-gate';
  gate.innerHTML = `
    <form class="kg-card" id="kg-form">
      <div class="brand-star" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center">✦</div>
      <h2 class="kg-title">Connect an AI Key</h2>
      ${reasonMsg ? `<div class="kg-alert">${escapeHtml(reasonMsg)}</div>` : ''}
      <p class="kg-copy">Choose a provider and paste your API key. Models will switch automatically.</p>
      <div class="kg-tabs">
        <button type="button" class="kg-tab ${gateProvider === 'groq' ? 'active' : ''}" data-p="groq">Groq</button>
        <button type="button" class="kg-tab ${gateProvider === 'openai' ? 'active' : ''}" data-p="openai">OpenAI</button>
        <button type="button" class="kg-tab ${gateProvider === 'gemini' ? 'active' : ''}" data-p="gemini">Gemini</button>
      </div>
      <input id="kg-input" type="password" placeholder="${PROVIDERS[gateProvider].placeholder}" autocomplete="off" spellcheck="false"/>
      <div class="kg-row">
        <a id="kg-get-link" class="kg-link" href="${PROVIDERS[gateProvider].keyUrl}" target="_blank" rel="noopener noreferrer">Generate key on ${PROVIDERS[gateProvider].label} →</a>
      </div>
      <div id="kg-error"></div>
      <button type="submit" class="cta-btn lg">Continue to Selvi →</button>
      <p class="kg-note"><strong>Privacy-First:</strong> Stored strictly in memory for this tab only.</p>
    </form>`;
  document.body.appendChild(gate);

  const inp = document.getElementById('kg-input');
  const getLink = document.getElementById('kg-get-link');
  const syncGateProv = (p) => {
    gateProvider = p;
    gate.querySelectorAll('.kg-tab').forEach(b => b.classList.toggle('active', b.dataset.p === p));
    inp.placeholder = PROVIDERS[p].placeholder;
    getLink.href = PROVIDERS[p].keyUrl;
    getLink.textContent = `Generate key on ${PROVIDERS[p].label} →`;
  };

  gate.querySelectorAll('.kg-tab').forEach(b => b.addEventListener('click', () => syncGateProv(b.dataset.p)));
  inp.addEventListener('input', () => {
    const detected = detectProviderFromKey(inp.value.trim());
    if (detected && detected !== gateProvider) syncGateProv(detected);
  });
  inp.focus();

  document.getElementById('kg-form').addEventListener('submit', e => {
    e.preventDefault();
    const val = inp.value.trim();
    if (!val) {
      document.getElementById('kg-error').textContent = 'Please paste your API key.';
      inp.focus();
      return;
    }
    const detected = detectProviderFromKey(val);
    setActiveProvider(detected || gateProvider);
    apiKey = val;
    gate.remove();
    document.getElementById('ui')?.focus();
  });
}

// ===== Helpers & Init =====
function hk(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    send();
  }
}

function ar(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 140) + 'px';
}

function scrollB() {
  const ca = document.getElementById('ca');
  if (ca) setTimeout(() => { ca.scrollTop = ca.scrollHeight; }, 40);
}

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (document.getElementById('cmd-backdrop').hidden) openCommandPalette();
    else closeCommandPalette();
  } else if (e.key === 'Escape') {
    closeCommandPalette();
    closeDrawer();
    hideSlashMenu();
    closeModelMenu();
  }
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#model-drop-wrap')) closeModelMenu();
});

// ===== Cinematic Landing Dialogue Sequence (Preloaded Swara MP3s) + FLIP Glide + Auth =====
const INTRO_LINES = [
  'Namaste! Main hoon <span class="italic accent-word">Selvi</span>, your personal AI companion.',
  'Whether it\'s coding, tough questions, or everyday conversations — I think fast and keep your privacy first.',
  'I speak both <strong>Hindi &amp; English</strong> naturally, so you can just talk to me like a friend.',
  'Ready to explore together? <span class="italic accent-word">Let\'s begin!</span>',
];
const INTRO_AUDIO_SRCS = ['./assets/intro-1.mp3', './assets/intro-2.mp3', './assets/intro-3.mp3', './assets/intro-4.mp3'];
const introAudios = INTRO_AUDIO_SRCS.map(src => {
  const a = new Audio(src);
  a.preload = 'auto';
  return a;
});
let introTimers = [];
let introFinished = false;
let activeIntroAudio = null;

function stopIntroAudio() {
  introAudios.forEach(a => {
    a.onended = null;
    a.pause();
    try { a.currentTime = 0; } catch (_) {}
  });
  activeIntroAudio = null;
  if (!isSpeaking) setOrbState('idle');
}

function runLandingIntro() {
  const dlg = document.getElementById('land-dialogue');
  const card = document.getElementById('land-auth-card');
  const skipBtn = document.getElementById('skip-intro-btn');
  const soundHint = document.getElementById('sound-hint-pill');
  if (!dlg || !card) return;

  introTimers.forEach(clearTimeout);
  introTimers = [];
  stopIntroAudio();
  introFinished = false;
  card.hidden = true;
  if (skipBtn) skipBtn.hidden = false;
  if (soundHint) soundHint.hidden = true;

  let currentIdx = 0;

  const setDialogue = (idx) => {
    currentIdx = idx;
    dlg.classList.remove('fade-in');
    dlg.classList.add('fade-out');
    const t = setTimeout(() => {
      dlg.innerHTML = INTRO_LINES[idx];
      dlg.classList.remove('fade-out');
      dlg.classList.add('fade-in');
    }, idx === 0 ? 40 : 320);
    introTimers.push(t);
  };

  const playStep = (idx) => {
    if (introFinished) return;
    if (idx >= INTRO_LINES.length) {
      finishLandingIntro();
      return;
    }
    introTimers.forEach(clearTimeout);
    introTimers = [];
    setDialogue(idx);
    const audio = introAudios[idx];
    try { audio.currentTime = 0; } catch (_) {}
    activeIntroAudio = audio;
    setOrbState('thinking');

    audio.onplaying = () => {
      if (!introFinished) setOrbState('speaking');
    };
    audio.onended = () => {
      if (!introFinished) playStep(idx + 1);
    };

    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (soundHint) soundHint.hidden = true;
        if (!introFinished) setOrbState('speaking');
      }).catch(() => {
        // Browser autoplay blocked before first user interaction: show subtle hint & resume on first tap/key
        setOrbState('idle');
        if (soundHint) soundHint.hidden = false;
        const resumeOnGesture = () => {
          document.removeEventListener('pointerdown', resumeOnGesture);
          document.removeEventListener('touchstart', resumeOnGesture);
          document.removeEventListener('keydown', resumeOnGesture);
          if (soundHint) soundHint.hidden = true;
          if (!introFinished) playStep(currentIdx);
        };
        document.addEventListener('pointerdown', resumeOnGesture, { once: true });
        document.addEventListener('touchstart', resumeOnGesture, { once: true });
        document.addEventListener('keydown', resumeOnGesture, { once: true });
        introTimers.push(setTimeout(() => { if (!introFinished) setDialogue(1); }, 3200));
        introTimers.push(setTimeout(() => { if (!introFinished) setDialogue(2); }, 8200));
        introTimers.push(setTimeout(() => { if (!introFinished) setDialogue(3); }, 12600));
        introTimers.push(setTimeout(() => { if (!introFinished) finishLandingIntro(); }, 15500));
      });
    }
  };

  playStep(0);
}

function finishLandingIntro() {
  if (introFinished) return;
  introFinished = true;
  introTimers.forEach(clearTimeout);
  stopIntroAudio();
  const dlg = document.getElementById('land-dialogue');
  const actor = document.getElementById('selvi-actor');
  const card = document.getElementById('land-auth-card');
  const skipBtn = document.getElementById('skip-intro-btn');
  const soundHint = document.getElementById('sound-hint-pill');

  const beforeLeft = actor ? actor.getBoundingClientRect().left : 0;
  if (card) card.hidden = false;
  if (skipBtn) skipBtn.hidden = true;
  if (soundHint) soundHint.hidden = true;

  if (actor) {
    const afterLeft = actor.getBoundingClientRect().left;
    const dx = beforeLeft - afterLeft;
    if (Math.abs(dx) > 4 && actor.animate) {
      actor.animate(
        [
          { transform: `translate(${dx}px, 0px) scale(1.03)` },
          { transform: `translate(${dx * 0.45}px, -22px) scale(0.98)` },
          { transform: 'translate(0px, 0px) scale(1)' },
        ],
        { duration: 820, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }
  }

  if (dlg) {
    dlg.classList.add('fade-out');
    setTimeout(() => {
      dlg.innerHTML = '<span style="font-size:18px;color:var(--text-2)">Sign in or continue to start chatting.</span>';
      dlg.classList.remove('fade-out');
      dlg.classList.add('fade-in');
    }, 280);
  }
}

function switchAuthTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
  document.getElementById('form-login').hidden = tab !== 'login';
  document.getElementById('form-signup').hidden = tab !== 'signup';
}

async function saveToBrowserPasswordManager(email, password) {
  try {
    if (window.PasswordCredential && navigator.credentials?.store) {
      const cred = new window.PasswordCredential({ id: email, password, name: email.split('@')[0] });
      await navigator.credentials.store(cred);
    }
  } catch (_) {}
}

async function handleSignupSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('su-email').value.trim();
  const pass = document.getElementById('su-pass').value;
  const confirm = document.getElementById('su-confirm').value;
  const errEl = document.getElementById('su-err');
  if (pass !== confirm) {
    errEl.textContent = 'Passwords do not match.';
    return;
  }
  errEl.textContent = '';
  await saveToBrowserPasswordManager(email, pass);
  const first = email.split('@')[0].replace(/[._-]+/g, ' ').split(' ')[0];
  userProfile = { name: email, firstName: first.charAt(0).toUpperCase() + first.slice(1), email, picture: '' };
  updateGreeting();
  enterApp();
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-pass').value;
  const errEl = document.getElementById('login-err');
  if (!email || !pass) {
    errEl.textContent = 'Please enter your email and password.';
    return;
  }
  errEl.textContent = '';
  await saveToBrowserPasswordManager(email, pass);
  const first = email.split('@')[0].replace(/[._-]+/g, ' ').split(' ')[0];
  userProfile = { name: email, firstName: first.charAt(0).toUpperCase() + first.slice(1), email, picture: '' };
  updateGreeting();
  enterApp();
}

document.addEventListener('DOMContentLoaded', () => {
  mountOrbs();
  updateGreeting();
  setOrbState('idle');
  setupFileAttach();
  runLandingIntro();
  const ui = document.getElementById('ui');
  const io = document.getElementById('io');
  ui?.addEventListener('focus', () => io?.classList.add('focused'));
  ui?.addEventListener('blur', () => io?.classList.remove('focused'));
  checkServerKey();
  window.speechSynthesis?.getVoices();
});
