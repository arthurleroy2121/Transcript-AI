const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
const pillEl = document.getElementById('pill');
const spinnerEl = document.getElementById('spinner');
const cancelBtn = document.getElementById('cancel-btn');
const finishBtn = document.getElementById('finish-btn');

// High-DPI canvas
const dpr = window.devicePixelRatio || 1;
canvas.width = 72 * dpr;
canvas.height = 14 * dpr;
ctx.scale(dpr, dpr);

// State
let state = 'idle'; // idle | listening | transcribing
let mediaRecorder = null;
let audioChunks = [];
let animationId = null;
let cancelled = false;

// Smooth amplitude for visual effect
let smoothAmplitude = 0;

// ---- Persistent audio resources (initialized once, reused) ----
let audioContext = null;
let analyser = null;
let mediaStream = null;
let dataArray = null;
let frequencyData = null;
let audioReady = false;
let audioInitPromise = null;

const MIME_TYPE = (() => {
  try {
    return MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';
  } catch {
    return 'audio/webm';
  }
})();

async function ensureAudioReady() {
  if (audioReady) return true;
  if (audioInitPromise) return audioInitPromise;

  audioInitPromise = (async () => {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(mediaStream);
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      source.connect(analyser);
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      frequencyData = new Uint8Array(analyser.frequencyBinCount);

      audioReady = true;
      console.log('[Renderer] Audio initialized');
      return true;
    } catch (err) {
      console.error('[Renderer] Microphone access error:', err);
      audioInitPromise = null;
      return false;
    }
  })();

  return audioInitPromise;
}

// Pre-warm microphone on load so first Alt+R is instant
ensureAudioReady();

// ---- Audio Capture ----

async function startRecording() {
  // Draw idle bars + start animation immediately (no waiting)
  drawIdleBars();
  setState('listening');
  startVisualization();

  const ready = await ensureAudioReady();
  if (!ready) return;

  // Resume AudioContext if suspended (browser policy)
  if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }

  // Create a fresh MediaRecorder (instant — stream is already live)
  audioChunks = [];
  cancelled = false;
  mediaRecorder = new MediaRecorder(mediaStream, { mimeType: MIME_TYPE });

  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) {
      audioChunks.push(e.data);
    }
  };

  mediaRecorder.onstop = async () => {
    if (cancelled) {
      console.log('[Renderer] Recording cancelled, discarding audio');
      cancelled = false;
      audioChunks = [];
      return;
    }

    if (audioChunks.length === 0) {
      console.warn('[Renderer] No audio chunks recorded');
      window.transcriptIA.notifyRecordingStopped();
      return;
    }

    const blob = new Blob(audioChunks, { type: MIME_TYPE });
    const arrayBuffer = await blob.arrayBuffer();
    console.log(`[Renderer] Sending audio: ${arrayBuffer.byteLength} bytes`);

    window.transcriptIA.sendAudioData(new Uint8Array(arrayBuffer));
    window.transcriptIA.notifyRecordingStopped();
  };

  mediaRecorder.start(100);
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
  }
  // Don't close mediaStream or audioContext — keep them for next recording
}

// ---- State Management ----

function setState(newState) {
  state = newState;

  switch (newState) {
    case 'idle':
      pillEl.classList.remove('transcribing');
      pillEl.classList.remove('locked');
      spinnerEl.classList.remove('visible');
      stopVisualization();
      clearCanvas();
      break;

    case 'listening':
      pillEl.classList.remove('transcribing');
      spinnerEl.classList.remove('visible');
      break;

    case 'transcribing':
      pillEl.classList.add('transcribing');
      pillEl.classList.remove('locked');
      spinnerEl.classList.add('visible');
      stopVisualization();
      drawFrozenBars();
      break;

    case 'error':
      pillEl.classList.remove('transcribing');
      pillEl.classList.remove('locked');
      spinnerEl.classList.remove('visible');
      stopVisualization();
      drawFrozenBars();
      break;
  }
}

// ---- Visualization ----

const NUM_BARS = 24;
const BAR_WIDTH = 1.5;
const BAR_GAP = 1.5;

function startVisualization() {
  if (animationId) return;

  function animate() {
    animationId = requestAnimationFrame(animate);
    drawBars();
  }
  animate();
}

function stopVisualization() {
  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
}

function getAmplitude() {
  if (!analyser || !dataArray) return 0;

  analyser.getByteTimeDomainData(dataArray);

  let sum = 0;
  for (let i = 0; i < dataArray.length; i++) {
    const v = (dataArray[i] - 128) / 128;
    sum += v * v;
  }
  const rms = Math.sqrt(sum / dataArray.length);

  smoothAmplitude += (rms - smoothAmplitude) * 0.3;
  return smoothAmplitude;
}

function drawBars() {
  const w = 72;
  const h = 14;
  const amplitude = getAmplitude();
  const time = Date.now() / 1000;

  ctx.clearRect(0, 0, w, h);

  if (analyser && frequencyData) {
    analyser.getByteFrequencyData(frequencyData);
  }

  for (let i = 0; i < NUM_BARS; i++) {
    const x = i * (BAR_WIDTH + BAR_GAP);

    let barHeight;
    if (analyser && frequencyData) {
      const binIndex = Math.floor((i / NUM_BARS) * (frequencyData.length * 0.6)) + 2;
      const value = frequencyData[Math.min(binIndex, frequencyData.length - 1)] / 255;
      barHeight = Math.max(value * h * 0.85, 2);
    } else {
      barHeight = 2 + Math.sin(time * 2 + i * 0.3) * 2;
    }

    const y = (h - barHeight) / 2;

    ctx.fillStyle = '#ffffff';
    const radius = BAR_WIDTH / 2;
    ctx.beginPath();
    ctx.roundRect(x, y, BAR_WIDTH, barHeight, radius);
    ctx.fill();
  }
}

function drawFrozenBars() {
  const w = 72;
  const h = 14;
  ctx.clearRect(0, 0, w, h);

  for (let i = 0; i < NUM_BARS; i++) {
    const x = i * (BAR_WIDTH + BAR_GAP);
    const barHeight = 3 + Math.sin(i * 0.4) * 2;
    const y = (h - barHeight) / 2;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    const radius = BAR_WIDTH / 2;
    ctx.beginPath();
    ctx.roundRect(x, y, BAR_WIDTH, barHeight, radius);
    ctx.fill();
  }
}

function drawIdleBars() {
  const w = 72;
  const h = 14;
  ctx.clearRect(0, 0, w, h);

  for (let i = 0; i < NUM_BARS; i++) {
    const x = i * (BAR_WIDTH + BAR_GAP);
    const barHeight = 2;
    const y = (h - barHeight) / 2;

    ctx.fillStyle = '#ffffff';
    const radius = BAR_WIDTH / 2;
    ctx.beginPath();
    ctx.roundRect(x, y, BAR_WIDTH, barHeight, radius);
    ctx.fill();
  }
}

function clearCanvas() {
  ctx.clearRect(0, 0, 72, 14);
}

// ---- IPC Handlers ----

window.transcriptIA.onStartRecording(() => {
  startRecording();
});

window.transcriptIA.onStopRecording(() => {
  stopRecording();
  stopVisualization();
  drawFrozenBars();
});

window.transcriptIA.onTranscribing(() => {
  setState('transcribing');
});

window.transcriptIA.onResetUI(() => {
  stopRecording();
  setState('idle');
  const errorEl = document.getElementById('error-msg');
  errorEl.classList.remove('visible');
  errorEl.textContent = '';
});

window.transcriptIA.onShowError((message) => {
  setState('error');
  const errorEl = document.getElementById('error-msg');
  errorEl.textContent = message;
  errorEl.classList.add('visible');
  console.error('[Renderer] Error:', message);
});

window.transcriptIA.onEnterLockedMode(() => {
  pillEl.classList.add('locked');
});

// ---- Locked mode buttons ----

cancelBtn.addEventListener('click', () => {
  cancelled = true;
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
  }
  window.transcriptIA.cancelRecording();
});

finishBtn.addEventListener('click', () => {
  window.transcriptIA.finishAndPaste();
});

// ---- Settings gear ----

document.getElementById('gear').addEventListener('click', () => {
  window.transcriptIA.openSettings();
});
