# Graph Report - .  (2026-04-20)

## Corpus Check
- Corpus is ~13,628 words - fits in a single context window. You may not need a graph.

## Summary
- 88 nodes · 95 edges · 21 communities detected
- Extraction: 75% EXTRACTED · 25% INFERRED · 0% AMBIGUOUS · INFERRED: 24 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Audio Visualization|Audio Visualization]]
- [[_COMMUNITY_STT & Formatting Services|STT & Formatting Services]]
- [[_COMMUNITY_Keyboard & Config Architecture|Keyboard & Config Architecture]]
- [[_COMMUNITY_Electron Window Management|Electron Window Management]]
- [[_COMMUNITY_Configuration Module|Configuration Module]]
- [[_COMMUNITY_Shortcut Handling|Shortcut Handling]]
- [[_COMMUNITY_Text Injection|Text Injection]]
- [[_COMMUNITY_Settings Renderer|Settings Renderer]]
- [[_COMMUNITY_Speech Transcription|Speech Transcription]]
- [[_COMMUNITY_Settings Window UI|Settings Window UI]]
- [[_COMMUNITY_Formatting Tests|Formatting Tests]]
- [[_COMMUNITY_Formatting Service|Formatting Service]]
- [[_COMMUNITY_System Tray|System Tray]]
- [[_COMMUNITY_Overlay Window|Overlay Window]]
- [[_COMMUNITY_Waveform Canvas|Waveform Canvas]]
- [[_COMMUNITY_Multilanguage Support|Multilanguage Support]]
- [[_COMMUNITY_App Launcher|App Launcher]]
- [[_COMMUNITY_Settings Preload|Settings Preload]]
- [[_COMMUNITY_Main Preload|Main Preload]]
- [[_COMMUNITY_Loading Spinner|Loading Spinner]]
- [[_COMMUNITY_Error Display|Error Display]]

## God Nodes (most connected - your core abstractions)
1. `getConfig()` - 5 edges
2. `startRecording()` - 5 edges
3. `setState()` - 5 edges
4. `Whisper STT (Speech-to-Text)` - 5 edges
5. `main.js (Electron Main Process)` - 5 edges
6. `loadConfig()` - 4 edges
7. `Groq API Provider` - 4 edges
8. `saveConfig()` - 3 edges
9. `saveConfigToDisk()` - 3 edges
10. `applyConfigToEnv()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `System Tray Icon (Concentric Circles)` --implements--> `System Tray Integration`  [INFERRED]
  assets/tray-icon.png → README.md
- `createTray()` --calls--> `getConfig()`  [INFERRED]
  src\main.js → src\config.js
- `startShortcutsFromConfig()` --calls--> `getConfig()`  [INFERRED]
  src\main.js → src\config.js
- `loadSettings()` --calls--> `getConfig()`  [INFERRED]
  src\settings-renderer.js → src\config.js
- `startShortcutsFromConfig()` --calls--> `initShortcuts()`  [INFERRED]
  src\main.js → src\shortcut.js

## Hyperedges (group relationships)
- **Voice Transcription Pipeline** — readme_arch_shortcut, readme_arch_renderer, readme_arch_stt_service, readme_arch_formatting_service, readme_arch_keyboard_inject [INFERRED 0.85]
- **Settings Configuration UI** — settings_shortcut_selector, settings_api_key_input, settings_formatting_toggle, settings_language_selector, settings_save_cancel, readme_arch_config [INFERRED 0.85]
- **STT Provider System** — readme_whisper_stt, readme_groq_api, readme_openrouter_api, readme_arch_stt_service, readme_hallucination_filter [INFERRED 0.80]

## Communities

### Community 0 - "Audio Visualization"
Cohesion: 0.29
Nodes (10): clearCanvas(), drawBars(), drawFrozenBars(), drawIdleBars(), ensureAudioReady(), getAmplitude(), setState(), startRecording() (+2 more)

### Community 1 - "STT & Formatting Services"
Cohesion: 0.2
Nodes (11): formatting-service.js (LLM Formatting), stt-service.js (Transcription Service), Electron 35 Framework, LLM Intelligent Formatting, Groq API Provider, Whisper Hallucination Filtering, OpenRouter API Provider, Transcript IA Application (+3 more)

### Community 2 - "Keyboard & Config Architecture"
Cohesion: 0.18
Nodes (11): config.js (Config Management), keyboard-inject.js (Text Injection), main.js (Electron Main Process), shortcut.js (Keyboard Hooks), Config Persistence (config.json), Global Keyboard Shortcuts, nut-js (Keyboard Automation), Text Injection (Clipboard + Ctrl+V) (+3 more)

### Community 3 - "Electron Window Management"
Cohesion: 0.27
Nodes (4): crc32(), createDefaultIcon(), createTray(), generateMinimalPNG()

### Community 4 - "Configuration Module"
Cohesion: 0.67
Nodes (5): applyConfigToEnv(), getConfig(), loadConfig(), saveConfig(), saveConfigToDisk()

### Community 5 - "Shortcut Handling"
Cohesion: 0.33
Nodes (2): startShortcutsFromConfig(), initShortcuts()

### Community 6 - "Text Injection"
Cohesion: 0.83
Nodes (3): injectText(), loadNutJs(), powershellPaste()

### Community 7 - "Settings Renderer"
Cohesion: 0.67
Nodes (2): loadSettings(), setCustomSelectValue()

### Community 8 - "Speech Transcription"
Cohesion: 0.83
Nodes (3): isSilenceHallucination(), stripWrappingQuotes(), transcribeAudio()

### Community 9 - "Settings Window UI"
Cohesion: 0.67
Nodes (3): Settings Gear Button, settings-renderer.js (Settings UI), Settings Window (settings.html)

### Community 10 - "Formatting Tests"
Cohesion: 1.0
Nodes (0): 

### Community 11 - "Formatting Service"
Cohesion: 1.0
Nodes (0): 

### Community 12 - "System Tray"
Cohesion: 1.0
Nodes (2): System Tray Integration, System Tray Icon (Concentric Circles)

### Community 13 - "Overlay Window"
Cohesion: 1.0
Nodes (2): Overlay Window (index.html), renderer.js (Overlay UI + Audio Capture)

### Community 14 - "Waveform Canvas"
Cohesion: 1.0
Nodes (2): Canvas Waveform Visualizer, Real-time Waveform Visualization

### Community 15 - "Multilanguage Support"
Cohesion: 1.0
Nodes (2): 11-Language Support, Language Selector (11 Languages)

### Community 16 - "App Launcher"
Cohesion: 1.0
Nodes (0): 

### Community 17 - "Settings Preload"
Cohesion: 1.0
Nodes (0): 

### Community 18 - "Main Preload"
Cohesion: 1.0
Nodes (0): 

### Community 19 - "Loading Spinner"
Cohesion: 1.0
Nodes (1): Processing Spinner

### Community 20 - "Error Display"
Cohesion: 1.0
Nodes (1): Error Message Display

## Knowledge Gaps
- **20 isolated node(s):** `Real-time Waveform Visualization`, `Whisper Hallucination Filtering`, `Electron 35 Framework`, `uiohook-napi (OS-level Key Capture)`, `nut-js (Keyboard Automation)` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Formatting Tests`** (2 nodes): `test-formatting.js`, `main()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Formatting Service`** (2 nodes): `formatText()`, `formatting-service.js`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `System Tray`** (2 nodes): `System Tray Integration`, `System Tray Icon (Concentric Circles)`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Overlay Window`** (2 nodes): `Overlay Window (index.html)`, `renderer.js (Overlay UI + Audio Capture)`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Waveform Canvas`** (2 nodes): `Canvas Waveform Visualizer`, `Real-time Waveform Visualization`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Multilanguage Support`** (2 nodes): `11-Language Support`, `Language Selector (11 Languages)`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `App Launcher`** (1 nodes): `launch.js`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Settings Preload`** (1 nodes): `preload-settings.js`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Main Preload`** (1 nodes): `preload.js`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Loading Spinner`** (1 nodes): `Processing Spinner`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Error Display`** (1 nodes): `Error Message Display`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getConfig()` connect `Configuration Module` to `Electron Window Management`, `Shortcut Handling`, `Settings Renderer`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Why does `main.js (Electron Main Process)` connect `Keyboard & Config Architecture` to `STT & Formatting Services`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Why does `startShortcutsFromConfig()` connect `Shortcut Handling` to `Electron Window Management`, `Configuration Module`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `getConfig()` (e.g. with `createTray()` and `startShortcutsFromConfig()`) actually correct?**
  _`getConfig()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Whisper STT (Speech-to-Text)` (e.g. with `Whisper Hallucination Filtering` and `stt-service.js (Transcription Service)`) actually correct?**
  _`Whisper STT (Speech-to-Text)` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `main.js (Electron Main Process)` (e.g. with `config.js (Config Management)` and `stt-service.js (Transcription Service)`) actually correct?**
  _`main.js (Electron Main Process)` has 5 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Real-time Waveform Visualization`, `Whisper Hallucination Filtering`, `Electron 35 Framework` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._