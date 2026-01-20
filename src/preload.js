const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('voiceType', {
    onRecordingState: (callback) => {
        ipcRenderer.on('recording-state', (event, state) => callback(state));
    },
    onStartRecording: (callback) => {
        ipcRenderer.on('start-recording', () => callback());
    },
    onStopRecording: (callback) => {
        ipcRenderer.on('stop-recording', () => callback());
    },
    sendAudioData: (audioData) => {
        ipcRenderer.send('audio-data', audioData);
    },
    sendAutoStop: () => {
        ipcRenderer.send('auto-stop');
    },
    getRecordingState: () => ipcRenderer.invoke('get-recording-state')
});

