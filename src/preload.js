const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('transcriptIA', {
  onStartRecording: (callback) => {
    ipcRenderer.on('start-recording', () => callback());
  },
  onStopRecording: (callback) => {
    ipcRenderer.on('stop-recording', () => callback());
  },
  onTranscribing: (callback) => {
    ipcRenderer.on('transcribing', () => callback());
  },
  onResetUI: (callback) => {
    ipcRenderer.on('reset-ui', () => callback());
  },
  onShowError: (callback) => {
    ipcRenderer.on('show-error', (event, message) => callback(message));
  },
  sendAudioData: (arrayBuffer) => {
    ipcRenderer.send('audio-data', arrayBuffer);
  },
  notifyRecordingStopped: () => {
    ipcRenderer.send('recording-stopped');
  },
  openSettings: () => {
    ipcRenderer.send('open-settings');
  },
  onEnterLockedMode: (callback) => {
    ipcRenderer.on('enter-locked-mode', () => callback());
  },
  cancelRecording: () => {
    ipcRenderer.send('cancel-recording');
  },
  finishAndPaste: () => {
    ipcRenderer.send('finish-and-paste');
  },
});
