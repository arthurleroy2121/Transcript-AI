# Transcript IA — Voice Dictation, Anywhere

> Hold a shortcut. Speak. The text appears in your active application — no copy-paste, no window switching.

A desktop app (Electron) for instant voice dictation on **Windows** and **macOS**. Whisper large-v3 via Groq. Cursor injection. 11 languages.

---

## What it does

Transcript IA sits between your voice and any open application:

1. **Hold** your chosen keyboard shortcut — the floating overlay appears with a live waveform
2. **Speak** into your microphone — the waveform reacts in real time
3. **Release** — audio is sent to Whisper, transcribed, then (optionally) formatted by an LLM
4. **Text is injected** automatically at your cursor position

Works in Word, VS Code, the browser, a terminal, or any text field.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Main process (main.js)                │
│                                                         │
│  shortcut.js          config.js          tray + GUI     │
│  (uiohook-napi)  →   (config.json)   →  (settings.html) │
│       │                                                 │
│       ▼                                                 │
│  renderer.js  ──── Web Audio API ──── Canvas waveform   │
│       │                                                 │
│       ▼                                                 │
│  stt-service.js  ──→  Groq API (Whisper large-v3)       │
│                   └─→  OpenRouter (fallback)            │
│       │                                                 │
│       ▼                                                 │
│  formatting-service.js  ──→  LLM (llama-3.3-70b)       │
│       │                      punctuation, dates, struct │
│       ▼                                                 │
│  keyboard-inject.js  ──→  clipboard + Ctrl+V            │
│                        └─→  PowerShell (fallback Win)   │
└─────────────────────────────────────────────────────────┘
```

Each module has a strict single responsibility. A Graphify knowledge graph (`graphify-out/`) maps inter-module relationships so AI agents can navigate the codebase without scanning every file.

---

## Features

**Dictation & transcription**
- Whisper large-v3 via Groq (default) or OpenRouter
- 11 languages: French, English, Spanish, German, Italian, Portuguese, Japanese, Chinese, Korean, Arabic + auto-detection
- Whisper hallucination filtering on silence (removes false positives like "thank you", "subtitles"…)

**Smart formatting (optional LLM pass)**
- Converts spoken punctuation: "period", "comma", "new line"
- Formats numbers, dates, and document structure (email, list, paragraph)
- Powered by llama-3.3-70b-versatile via Groq

**Injection & OS**
- Injects at the active cursor via clipboard + Ctrl+V simulation
- PowerShell fallback on Windows
- Original clipboard content is restored after injection
- 4 shortcuts to choose from: `Ctrl+Alt`, `Ctrl+Win`, `Ctrl+Space`, `Ctrl+Shift`

**Interface**
- Floating overlay with animated canvas waveform reacting to your voice
- System tray icon with context menu
- Built-in settings GUI (language, shortcut, API key, formatting toggle)
- Settings persisted in `config.json` (userData), taking priority over `.env`

---

## Tech stack

| Layer | Technology |
|---|---|
| Desktop framework | Electron 35 |
| OS shortcuts | uiohook-napi (OS-level keyboard hooks) |
| Text injection | @nut-tree-fork/nut-js + clipboard + PowerShell |
| STT | Groq API → Whisper large-v3 |
| LLM formatting | Groq API → llama-3.3-70b-versatile |
| Alternate STT | OpenRouter API → Whisper |
| Visualization | Web Audio API + Canvas |
| Codebase graph | Graphify (`graphify-out/`) |

---

## Quick start

### Prerequisites

- Node.js ≥ 18
- A [Groq](https://console.groq.com) API key (free) or [OpenRouter](https://openrouter.ai)

### Install

```bash
git clone https://github.com/arthurleroy2121/Transcript-AI.git
cd Transcript-AI
npm install
```

Copy `.env.example` to `.env` and fill in your key:

```bash
cp .env.example .env
```

```env
STT_PROVIDER=groq                  # groq | openrouter
GROQ_API_KEY=your_key_here
OPENROUTER_API_KEY=                # if provider = openrouter
STT_MODEL=whisper-large-v3
STT_LANGUAGE=fr                    # fr, en, es, de, it, pt, ja, zh, ko, ar
```

> ⚠️ Never commit your `.env` — it contains your API keys.

### Run

```bash
npm start
```

The icon appears in the system tray. Hold your shortcut and speak.

### Build a distributable

```bash
npm run build:win    # → .exe installer (NSIS)
npm run build:mac    # → .dmg image
```

Output files land in `dist/`.

---

## Repo layout

```
.
├── README.md
├── CLAUDE.md                      ← AI agent instructions (Graphify workflow)
├── .env.example                   ← environment variable template
│
├── src/
│   ├── main.js                    ← main Electron process, IPC, windows, tray
│   ├── config.js                  ← config management (config.json + .env seed)
│   ├── stt-service.js             ← audio transcription (Groq / OpenRouter → Whisper)
│   ├── formatting-service.js      ← LLM formatting (punctuation, numbers, structure)
│   ├── shortcut.js                ← global keyboard hooks (uiohook-napi)
│   ├── keyboard-inject.js         ← text injection (clipboard + Ctrl+V, PS fallback)
│   ├── renderer.js                ← overlay UI, audio capture, waveform
│   ├── settings-renderer.js       ← settings window UI
│   ├── preload.js                 ← IPC bridge for the main window
│   ├── preload-settings.js        ← IPC bridge for the settings window
│   ├── index.html                 ← floating overlay HTML
│   ├── settings.html              ← settings window HTML
│   ├── styles.css                 ← overlay styles
│   └── settings.css               ← settings styles
│
├── graphify-out/                  ← codebase knowledge graph
│   ├── GRAPH_REPORT.md            ← report: communities, God Nodes, key relations
│   └── graph.json                 ← full graph (modules + edges)
│
├── assets/
│   └── tray-icon.png
│
├── launch.js                      ← alternative launch script
└── test-formatting.js             ← formatting service tests
```

---

## Codebase knowledge graph (Graphify)

The project ships with a **knowledge graph** generated by [Graphify](https://github.com/graphify) that maps module communities and their dependencies. It lets AI agents (and humans) navigate the codebase without reading every file upfront.

Identified communities: `Speech Transcription` · `Formatting Service` · `Shortcut Handling` · `Configuration Module`

To update the graph after significant code changes:

```bash
/graphify . --update
```
