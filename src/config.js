const { app } = require('electron');
const path = require('path');
const fs = require('fs');

const CONFIG_FILE = path.join(app.getPath('userData'), 'config.json');

const DEFAULTS = {
  apiKey: '',
  language: 'fr',
  shortcut: { combo: 'Ctrl+Alt' },
  sttProvider: 'groq',
  sttModel: 'whisper-large-v3',
  formattingEnabled: true,
  formattingModel: 'llama-3.3-70b-versatile',
};

let config = null;

function loadConfig() {
  // Try reading existing config
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
      config = { ...DEFAULTS, ...JSON.parse(raw) };
    }
  } catch {
    config = null;
  }

  // Seed from .env if no config exists
  if (!config) {
    config = {
      apiKey: process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY || '',
      language: process.env.STT_LANGUAGE || 'fr',
      shortcut: { combo: 'Ctrl+Alt' },
      sttProvider: (process.env.STT_PROVIDER || 'groq').toLowerCase(),
      sttModel: process.env.STT_MODEL || 'whisper-large-v3',
    };
    saveConfigToDisk();
  }

  applyConfigToEnv();
  return config;
}

function saveConfig(partial) {
  config = { ...config, ...partial };
  // Ensure shortcut is properly merged
  if (partial.shortcut) {
    config.shortcut = { combo: partial.shortcut.combo || DEFAULTS.shortcut.combo };
  }
  saveConfigToDisk();
  applyConfigToEnv();
  return config;
}

function saveConfigToDisk() {
  try {
    const dir = path.dirname(CONFIG_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Config] Failed to save:', err.message);
  }
}

function applyConfigToEnv() {
  if (!config) return;

  if (config.sttProvider === 'groq') {
    process.env.GROQ_API_KEY = config.apiKey;
  } else {
    process.env.OPENROUTER_API_KEY = config.apiKey;
  }
  process.env.STT_LANGUAGE = config.language;
  process.env.STT_PROVIDER = config.sttProvider;
  process.env.STT_MODEL = config.sttModel;
}

function getConfig() {
  if (!config) loadConfig();
  return { ...config };
}

module.exports = { loadConfig, saveConfig, getConfig };
