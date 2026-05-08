let nutjs = null;

async function loadNutJs() {
  if (!nutjs) {
    try {
      nutjs = require('@nut-tree-fork/nut-js');
      // Configure for fast typing
      nutjs.keyboard.config.autoDelayMs = 0;
    } catch {
      nutjs = null;
    }
  }
  return nutjs;
}

async function injectText(text, clipboard) {
  // Save current clipboard content
  let previousClipboard = '';
  try {
    previousClipboard = clipboard.readText();
  } catch {
    // Clipboard might be empty or inaccessible
  }

  // Write transcribed text to clipboard
  clipboard.writeText(text);

  // Try nut-js for Ctrl+V simulation
  const nut = await loadNutJs();
  if (nut) {
    try {
      const { Key } = nut;
      await nut.keyboard.pressKey(Key.LeftControl, Key.V);
      await nut.keyboard.releaseKey(Key.LeftControl, Key.V);
    } catch (err) {
      console.error('nut-js paste failed, trying PowerShell fallback:', err.message);
      await powershellPaste();
    }
  } else {
    // Fallback: PowerShell SendKeys
    await powershellPaste();
  }

  // Restore previous clipboard after a short delay
  setTimeout(() => {
    try {
      clipboard.writeText(previousClipboard);
    } catch {
      // Ignore restore errors
    }
  }, 500);
}

async function powershellPaste() {
  const { exec } = require('child_process');
  return new Promise((resolve) => {
    exec(
      'powershell -Command "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait(\'^v\')"',
      (err) => {
        if (err) console.error('PowerShell paste fallback failed:', err.message);
        resolve();
      }
    );
  });
}

module.exports = { injectText };
