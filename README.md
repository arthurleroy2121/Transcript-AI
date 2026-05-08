# Transcript IA

Application de bureau (Electron) pour la dictée vocale instantanée sur Windows et macOS. Maintenez un raccourci clavier pour dicter — le texte transcrit est automatiquement tapé à la position de votre curseur, dans n'importe quelle application.

## Fonctionnalités

- **Raccourcis clavier globaux** — 4 combinaisons au choix : Ctrl+Alt, Ctrl+Win, Ctrl+Space, Ctrl+Shift
- **Transcription vocale (STT)** — Whisper large-v3 via Groq (défaut) ou OpenRouter
- **Formatage intelligent** — LLM optionnel qui convertit la ponctuation dictée (« point », « virgule »), formate les nombres, dates, et détecte la structure (email, liste, paragraphe)
- **Injection automatique** — le texte est collé au curseur actif via clipboard + simulation Ctrl+V (fallback PowerShell)
- **Visualisation temps réel** — forme d'onde animée (canvas) réagissant à la voix
- **11 langues** — français, anglais, espagnol, allemand, italien, portugais, japonais, chinois, coréen, arabe + auto-détection
- **Filtrage des hallucinations** — suppression des faux positifs Whisper sur silence (« merci », « sous-titres »…)
- **Barre des tâches** — icône system tray avec menu contextuel
- **Fenêtre de paramètres** — GUI intégrée pour langue, raccourci, clé API, formatage
- **Préservation du presse-papiers** — le contenu original est restauré après injection

## Installation

**Prérequis :** Node.js 18+, npm

```bash
git clone <url-du-repo>
cd transcript-ia
npm install
```

Copiez `.env.example` en `.env` et renseignez votre clé API :

```bash
cp .env.example .env
```

Obtenez une clé gratuite sur [console.groq.com](https://console.groq.com) ou [openrouter.ai](https://openrouter.ai).

> **⚠️ Ne committez jamais votre fichier `.env`** — il contient vos clés API.

## Configuration

### Variables d'environnement (.env)

| Variable | Défaut | Description |
|---|---|---|
| `STT_PROVIDER` | `groq` | Provider STT : `groq` ou `openrouter` |
| `GROQ_API_KEY` | — | Clé API Groq |
| `OPENROUTER_API_KEY` | — | Clé API OpenRouter (si provider = openrouter) |
| `STT_MODEL` | `whisper-large-v3` | Modèle Whisper utilisé |
| `STT_LANGUAGE` | `fr` | Code langue ISO (fr, en, es, de…) |

### Paramètres GUI

La fenêtre de paramètres (accessible depuis le tray ou l'icône engrenage) permet de modifier :
- Langue de transcription
- Raccourci clavier
- Clé API
- Activation/désactivation du formatage intelligent

Ces réglages sont persistés dans `config.json` (dossier userData) et prennent le pas sur les valeurs `.env`.

## Utilisation

1. **Lancez l'application** — `npm start` → l'icône apparaît dans la barre des tâches
2. **Maintenez le raccourci** (ex. Ctrl+Alt) — l'overlay flottant s'affiche avec la forme d'onde
3. **Parlez dans votre micro** — les ondes réagissent en temps réel
4. **Relâchez les touches** — l'audio est envoyé à l'API Whisper, transcrit, puis (optionnellement) formaté par le LLM
5. **Le texte est injecté** automatiquement à la position du curseur

Fonctionne dans Word, VS Code, navigateur, terminal, etc.

## Architecture

```
src/
├── main.js                 # Processus principal Electron, IPC, fenêtres, tray
├── config.js               # Gestion config (config.json + seed .env)
├── stt-service.js          # Transcription audio via Groq/OpenRouter (Whisper)
├── formatting-service.js   # Formatage LLM (ponctuation, nombres, structure)
├── shortcut.js             # Hooks clavier globaux (uiohook-napi)
├── keyboard-inject.js      # Injection texte (clipboard + Ctrl+V, fallback PowerShell)
├── renderer.js             # UI overlay, capture audio, visualisation forme d'onde
├── settings-renderer.js    # UI fenêtre de paramètres
├── index.html              # HTML fenêtre overlay
├── settings.html           # HTML fenêtre paramètres
├── preload.js              # Bridge IPC fenêtre principale
├── preload-settings.js     # Bridge IPC fenêtre paramètres
├── styles.css              # Styles overlay
└── settings.css            # Styles paramètres

assets/
└── tray-icon.png           # Icône barre des tâches
```

### Stack technique

- **Electron 35** — framework desktop
- **uiohook-napi** — capture raccourcis clavier au niveau OS
- **@nut-tree-fork/nut-js** — automatisation clavier pour injection texte
- **Groq API** — STT (Whisper) + formatage (llama-3.3-70b-versatile)
- **OpenRouter API** — STT alternatif (Whisper)
- **Web Audio API + Canvas** — capture micro et visualisation

## Build

```bash
# Windows — installeur .exe (NSIS)
npm run build:win

# macOS — image .dmg
npm run build:mac
```

Les fichiers générés sont dans le dossier `dist/`.
