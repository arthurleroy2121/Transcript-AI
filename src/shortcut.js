const { uIOhook, UiohookKey } = require('uiohook-napi');

let isRecording = false;
let callbacks = null;

// Track which modifier groups are held
let modifier1Held = false;
let modifier2Held = false;

// Debounce timers to prevent flickering on rapid key events
let startTimer = null;
let stopTimer = null;
const DEBOUNCE_MS = 80; // ms to wait before acting on state changes

// Double-tap detection
const QUICK_TAP_MAX_MS = 250;    // hold duration that still counts as a tap
const DOUBLE_TAP_WINDOW_MS = 400; // gap between end of tap 1 and end of tap 2
let pressStartTime = 0;
let lastTapEndTime = 0;
let lockedMode = false;

// Configured key codes (set by initShortcuts)
let modifier1Codes = [];
let modifier2Codes = [];

// Available two-modifier combos
const COMBO_MAP = {
  'Ctrl+Win': {
    codes1: [UiohookKey.Ctrl, UiohookKey.CtrlRight],
    codes2: [UiohookKey.Meta, UiohookKey.MetaRight],
  },
  'Ctrl+Space': {
    codes1: [UiohookKey.Ctrl, UiohookKey.CtrlRight],
    codes2: [UiohookKey.Space],
  },
  'Ctrl+Alt': {
    codes1: [UiohookKey.Ctrl, UiohookKey.CtrlRight],
    codes2: [UiohookKey.Alt, UiohookKey.AltRight],
  },
  'Ctrl+Shift': {
    codes1: [UiohookKey.Ctrl, UiohookKey.CtrlRight],
    codes2: [UiohookKey.Shift, UiohookKey.ShiftRight],
  },
};

function initShortcuts({ onHoldStart, onHoldEnd, onEnterLocked, onFinishAndPaste, combo }) {
  callbacks = { onHoldStart, onHoldEnd, onEnterLocked, onFinishAndPaste };

  combo = combo || 'Ctrl+Alt';
  const mapping = COMBO_MAP[combo] || COMBO_MAP['Ctrl+Alt'];
  modifier1Codes = mapping.codes1;
  modifier2Codes = mapping.codes2;

  console.log(`[Shortcut] Configured combo: ${combo}`);

  modifier1Held = false;
  modifier2Held = false;
  isRecording = false;
  lockedMode = false;
  lastTapEndTime = 0;

  uIOhook.on('keydown', onKeyDown);
  uIOhook.on('keyup', onKeyUp);
  uIOhook.start();
}

function onKeyDown(e) {
  const wasBothHeld = modifier1Held && modifier2Held;

  if (modifier1Codes.includes(e.keycode)) {
    modifier1Held = true;
  }
  if (modifier2Codes.includes(e.keycode)) {
    modifier2Held = true;
  }

  const bothHeld = modifier1Held && modifier2Held;
  const justEngaged = bothHeld && !wasBothHeld;

  if (!justEngaged) return;

  // Shortcut pressed while overlay is locked → "finish and paste"
  if (lockedMode) {
    console.log('[SHORTCUT] Combo pressed while locked -> FINISH AND PASTE');
    lockedMode = false;
    isRecording = false;
    lastTapEndTime = 0;
    if (startTimer) { clearTimeout(startTimer); startTimer = null; }
    if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
    callbacks.onFinishAndPaste && callbacks.onFinishAndPaste();
    return;
  }

  pressStartTime = Date.now();

  // Cancel any pending stop (keys re-pressed quickly) — always, not just when !isRecording
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }

  if (!isRecording) {
    // Debounce the start to avoid flickering
    if (!startTimer) {
      startTimer = setTimeout(() => {
        startTimer = null;
        // Re-check state after debounce period
        if (modifier1Held && modifier2Held && !isRecording) {
          console.log('[SHORTCUT] Combo detected -> START recording');
          isRecording = true;
          callbacks.onHoldStart();
        }
      }, DEBOUNCE_MS);
    }
  }
}

function onKeyUp(e) {
  const wasBothHeld = modifier1Held && modifier2Held;

  if (modifier1Codes.includes(e.keycode)) {
    modifier1Held = false;
  }
  if (modifier2Codes.includes(e.keycode)) {
    modifier2Held = false;
  }

  const bothHeld = modifier1Held && modifier2Held;
  const justDisengaged = wasBothHeld && !bothHeld;

  if (!justDisengaged) return;

  // Ignore releases while locked
  if (lockedMode) return;

  const now = Date.now();
  const holdDuration = now - pressStartTime;
  const isQuickTap = holdDuration < QUICK_TAP_MAX_MS;

  if (isQuickTap) {
    // Check for double-tap completion
    if (lastTapEndTime && (now - lastTapEndTime) < DOUBLE_TAP_WINDOW_MS) {
      console.log('[SHORTCUT] Double-tap detected -> LOCK mode');
      if (startTimer) { clearTimeout(startTimer); startTimer = null; }
      if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
      lastTapEndTime = 0;
      if (!isRecording) {
        isRecording = true;
        callbacks.onHoldStart();
      }
      lockedMode = true;
      callbacks.onEnterLocked && callbacks.onEnterLocked();
      return;
    }

    // First quick tap: remember it, then let normal stop logic run if recording
    lastTapEndTime = now;
  } else {
    // Long hold: invalidate any tap history
    lastTapEndTime = 0;
  }

  if (isRecording) {
    // Cancel any pending start
    if (startTimer) {
      clearTimeout(startTimer);
      startTimer = null;
    }

    // Debounce the stop to avoid flickering
    if (!stopTimer) {
      stopTimer = setTimeout(() => {
        stopTimer = null;
        // Re-check state after debounce period
        if (!modifier1Held || !modifier2Held) {
          if (lockedMode) return; // a double-tap locked us mid-debounce
          isRecording = false;
          callbacks.onHoldEnd();
        }
      }, DEBOUNCE_MS);
    }
  }
}

function resetLockState() {
  lockedMode = false;
  lastTapEndTime = 0;
  isRecording = false;
  if (startTimer) { clearTimeout(startTimer); startTimer = null; }
  if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
}

function destroyShortcuts() {
  try {
    uIOhook.removeListener('keydown', onKeyDown);
    uIOhook.removeListener('keyup', onKeyUp);
    uIOhook.stop();
  } catch {
    // Already stopped
  }
  if (startTimer) { clearTimeout(startTimer); startTimer = null; }
  if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
  modifier1Held = false;
  modifier2Held = false;
  isRecording = false;
  lockedMode = false;
  lastTapEndTime = 0;
}

module.exports = { initShortcuts, destroyShortcuts, resetLockState };
