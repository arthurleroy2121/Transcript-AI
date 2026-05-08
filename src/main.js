const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, clipboard } = require('electron');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { loadConfig, saveConfig, getConfig } = require('./config');
const { initShortcuts, destroyShortcuts, resetLockState } = require('./shortcut');
const { transcribeAudio } = require('./stt-service');
const { injectText } = require('./keyboard-inject');
const { formatText } = require('./formatting-service');

const ERROR_MESSAGES = {
  NO_API_KEY: 'Clef API non configuree',
  NETWORK_ERROR: 'Pas de connexion internet',
  INVALID_API_KEY: 'Clef API invalide',
  INSUFFICIENT_CREDITS: 'Credits insuffisants',
  RATE_LIMIT: 'Trop de requetes, reessayez',
  API_ERROR: 'Erreur du service',
};

let mainWindow = null;
let settingsWindow = null;
let tray = null;
let isProcessing = false;
let safetyTimeout = null;
let errorTimeout = null;

function createWindow() {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
  const winWidth = 150;
  const winHeight = 70;

  mainWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    x: Math.round((screenWidth - winWidth) / 2),
    y: Math.round((screenHeight - winHeight) / 2),
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    resizable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createSettingsWindow() {
  if (settingsWindow) {
    settingsWindow.focus();
    return;
  }

  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;
  const winW = 400;
  const winH = 520;

  settingsWindow = new BrowserWindow({
    width: winW,
    height: winH,
    x: Math.round((sw - winW) / 2),
    y: Math.round((sh - winH) / 2),
    frame: false,
    transparent: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    focusable: true,
    resizable: false,
    backgroundColor: '#0c0c0c',
    webPreferences: {
      preload: path.join(__dirname, 'preload-settings.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  settingsWindow.loadFile(path.join(__dirname, 'settings.html'));

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function createTray() {
  const iconPath = path.join(__dirname, '..', 'assets', 'tray-icon.png');
  let trayIcon;

  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) throw new Error('empty');
  } catch {
    // Generate a simple 16x16 icon programmatically
    trayIcon = nativeImage.createFromBuffer(createDefaultIcon());
  }

  tray = new Tray(trayIcon.resize({ width: 16, height: 16 }));

  const config = getConfig();
  const shortcutLabel = config.shortcut.combo || 'Ctrl+Alt';
  tray.setToolTip(`Transcript IA — ${shortcutLabel} pour dicter`);

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Transcript IA', enabled: false },
    { type: 'separator' },
    { label: 'Paramètres', click: () => createSettingsWindow() },
    { type: 'separator' },
    { label: 'Quitter', click: () => app.quit() },
  ]);

  tray.setContextMenu(contextMenu);
}

function createDefaultIcon() {
  // Create a simple 16x16 PNG with a microphone-like icon
  // Minimal valid PNG: 16x16, RGBA
  const { createCanvas } = (() => {
    try {
      return require('canvas');
    } catch {
      return { createCanvas: null };
    }
  })();

  // Fallback: create a simple colored square as PNG using raw bytes
  return generateMinimalPNG(16, 16, [100, 100, 255, 255]); // Blue square
}

function generateMinimalPNG(width, height, color) {
  // Minimal PNG generator for a solid color icon
  const zlib = require('zlib');

  // Build raw image data (filter byte + RGBA per pixel per row)
  const rawData = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    rawData[y * (width * 4 + 1)] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const offset = y * (width * 4 + 1) + 1 + x * 4;
      rawData[offset] = color[0];
      rawData[offset + 1] = color[1];
      rawData[offset + 2] = color[2];
      rawData[offset + 3] = color[3];
    }
  }

  const compressed = zlib.deflateSync(rawData);

  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0); // length
  ihdr.write('IHDR', 4);
  ihdr.writeUInt32BE(width, 8);
  ihdr.writeUInt32BE(height, 12);
  ihdr[16] = 8; // bit depth
  ihdr[17] = 6; // color type: RGBA
  ihdr[18] = 0; // compression
  ihdr[19] = 0; // filter
  ihdr[20] = 0; // interlace
  const ihdrCrc = crc32(ihdr.subarray(4, 21));
  ihdr.writeInt32BE(ihdrCrc, 21);

  // IDAT chunk
  const idat = Buffer.alloc(compressed.length + 12);
  idat.writeUInt32BE(compressed.length, 0);
  idat.write('IDAT', 4);
  compressed.copy(idat, 8);
  const idatCrc = crc32(Buffer.concat([Buffer.from('IDAT'), compressed]));
  idat.writeInt32BE(idatCrc, compressed.length + 8);

  // IEND chunk
  const iend = Buffer.from([0, 0, 0, 0, 73, 69, 78, 68, 0xAE, 0x42, 0x60, 0x82]);

  return Buffer.concat([signature, ihdr, idat, iend]);
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
    }
  }
  return (crc ^ 0xFFFFFFFF) | 0;
}

function showOverlay() {
  if (!mainWindow || isProcessing) return;

  // Re-center on screen in case resolution changed
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;
  mainWindow.setPosition(
    Math.round((sw - 200) / 2),
    Math.round(sh - 44 - 30 - 37)
  );

  mainWindow.showInactive();
  mainWindow.webContents.send('start-recording');
}

function hideOverlay() {
  if (!mainWindow) return;
  if (safetyTimeout) {
    clearTimeout(safetyTimeout);
    safetyTimeout = null;
  }
  resetLockState();
  mainWindow.hide();
  mainWindow.webContents.send('reset-ui');
}

function showErrorOverlay(errorCode) {
  if (!mainWindow) return;
  if (errorTimeout) {
    clearTimeout(errorTimeout);
    errorTimeout = null;
  }
  const message = ERROR_MESSAGES[errorCode] || 'Erreur inconnue';
  mainWindow.webContents.send('show-error', message);

  errorTimeout = setTimeout(() => {
    errorTimeout = null;
    hideOverlay();
  }, 4000);
}

function startShortcutsFromConfig() {
  const config = getConfig();
  initShortcuts({
    onHoldStart: showOverlay,
    onHoldEnd: () => {
      if (mainWindow && !isProcessing) {
        mainWindow.webContents.send('stop-recording');
      }
    },
    onEnterLocked: () => {
      if (mainWindow) mainWindow.webContents.send('enter-locked-mode');
    },
    onFinishAndPaste: () => {
      if (mainWindow && !isProcessing) {
        mainWindow.webContents.send('stop-recording');
      }
    },
    combo: config.shortcut.combo,
  });
}

// ---- IPC Handlers ----

ipcMain.on('audio-data', async (event, audioBuffer) => {
  console.log(`[Main] Received audio-data: ${audioBuffer?.byteLength ?? 'null'} bytes`);

  if (isProcessing) {
    console.log('[Main] Already processing, ignoring');
    return;
  }
  isProcessing = true;

  // Safety timeout: always hide after 20s max
  safetyTimeout = setTimeout(() => {
    console.warn('[Main] Safety timeout reached, hiding overlay');
    isProcessing = false;
    hideOverlay();
  }, 20000);

  try {
    const buf = Buffer.from(audioBuffer);
    console.log(`[Main] Buffer converted: ${buf.length} bytes`);

    if (buf.length === 0) {
      console.error('[Main] Empty audio buffer received');
      setTimeout(() => hideOverlay(), 1500);
      isProcessing = false;
      return;
    }

    // Show transcribing state
    if (mainWindow) {
      mainWindow.webContents.send('transcribing');
    }

    // Send to STT provider
    console.log('[Main] Calling STT...');
    const text = await transcribeAudio(buf);
    console.log(`[Main] STT returned: "${text}"`);

    // Optional LLM formatting
    let finalText = text;
    if (text && text.trim()) {
      const config = getConfig();
      console.log(`[Main] formattingEnabled=${config.formattingEnabled}, model=${config.formattingModel}`);
      if (config.formattingEnabled) {
        console.log('[Main] Applying LLM formatting...');
        finalText = await formatText(text.trim(), config.formattingModel);
        console.log(`[Main] Formatted text: "${finalText}"`);
      }
    }

    if (finalText && finalText.trim()) {
      // Inject text at cursor position (window is focusable:false, won't steal focus)
      console.log(`[Main] Injecting text: "${finalText.trim()}"`);
      await injectText(finalText.trim(), clipboard);

      // Hide overlay only after text has been injected
      hideOverlay();
    } else {
      console.log('[Main] Transcription returned empty text');
      hideOverlay();
    }
  } catch (err) {
    console.error('[Main] Transcription error:', err.message);
    showErrorOverlay(err.code || 'API_ERROR');
  } finally {
    isProcessing = false;
  }
});

ipcMain.on('recording-stopped', () => {
  console.log('[Main] Recording stopped signal received');
  // If no audio-data arrives within 3s, hide the overlay
  if (!isProcessing) {
    setTimeout(() => {
      if (!isProcessing) {
        console.log('[Main] No audio-data received, hiding overlay');
        hideOverlay();
      }
    }, 3000);
  }
});

ipcMain.on('cancel-recording', () => {
  console.log('[Main] Cancel recording requested');
  hideOverlay();
});

ipcMain.on('finish-and-paste', () => {
  console.log('[Main] Finish and paste requested');
  if (mainWindow && !isProcessing) {
    mainWindow.webContents.send('stop-recording');
  }
});

// Settings IPC
ipcMain.on('open-settings', () => {
  createSettingsWindow();
});

ipcMain.handle('get-config', () => {
  return getConfig();
});

ipcMain.handle('save-config', (event, newConfig) => {
  const oldConfig = getConfig();
  const updated = saveConfig(newConfig);

  // If shortcut changed, restart the hook
  const shortcutChanged = oldConfig.shortcut.combo !== updated.shortcut.combo;

  if (shortcutChanged) {
    console.log('[Main] Shortcut changed, restarting hook...');
    destroyShortcuts();
    startShortcutsFromConfig();

    // Update tray tooltip
    if (tray) {
      tray.setToolTip(`Transcript IA — ${updated.shortcut.combo} pour dicter`);
    }
  }

  return { success: true };
});

ipcMain.on('close-settings', () => {
  if (settingsWindow) {
    settingsWindow.close();
  }
});

// App lifecycle
app.on('ready', () => {
  loadConfig();
  createWindow();
  createTray();
  startShortcutsFromConfig();
});

app.on('window-all-closed', (e) => {
  // Keep app running in tray
  e.preventDefault?.();
});

app.on('before-quit', () => {
  destroyShortcuts();
});

// Prevent multiple instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}
