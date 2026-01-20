const path = require('path');
const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron');

// パッケージ化された環境では、.envはアプリのディレクトリにある
const envPath = app.isPackaged
    ? path.join(path.dirname(process.execPath), '.env')
    : path.join(__dirname, '../../.env');

require('dotenv').config({ path: envPath });

const { transcribe } = require('./transcribe');
const { typeText } = require('./input');

let mainWindow = null;
let isRecording = false;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 300,
        height: 80,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        resizable: false,
        skipTaskbar: true,
        show: false,
        focusable: false, // フォーカスを奪わない
        webPreferences: {
            preload: path.join(__dirname, '../preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

    // 画面中央下に配置
    const { screen } = require('electron');
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    mainWindow.setPosition(
        Math.round((width - 300) / 2),
        height - 120
    );
}

function toggleRecording() {
    if (!isRecording) {
        // 録音開始
        isRecording = true;
        mainWindow.showInactive(); // フォーカスを奪わずに表示
        mainWindow.webContents.send('recording-state', 'recording');
        mainWindow.webContents.send('start-recording');
    } else {
        // 録音停止をレンダラーに通知
        isRecording = false;
        mainWindow.webContents.send('recording-state', 'processing');
        mainWindow.webContents.send('stop-recording');
    }
}

// レンダラーから音声データを受信
ipcMain.on('audio-data', async (event, arrayBuffer) => {
    try {
        const buffer = Buffer.from(arrayBuffer);
        console.log('Received audio data:', buffer.length, 'bytes');

        const text = await transcribe(buffer);

        if (text && text.trim()) {
            mainWindow.hide();
            // 少し待ってからテキスト入力（フォーカスが戻るのを待つ）
            setTimeout(async () => {
                try {
                    await typeText(text);
                } catch (err) {
                    console.error('Type error:', err);
                }
            }, 150);
        } else {
            mainWindow.webContents.send('recording-state', 'idle');
            setTimeout(() => mainWindow.hide(), 1000);
        }
    } catch (error) {
        console.error('Transcription error:', error);
        mainWindow.webContents.send('recording-state', 'error');
        setTimeout(() => {
            mainWindow.hide();
            mainWindow.webContents.send('recording-state', 'idle');
        }, 2000);
    }
});

app.whenReady().then(() => {
    createWindow();

    // APIキーのチェック
    if (!process.env.DEEPGRAM_API_KEY) {
        console.warn('Warning: DEEPGRAM_API_KEY is not set. Please set it in .env file or environment variable.');
    }

    // F1キーでトグル
    const ret = globalShortcut.register('F1', toggleRecording);
    if (!ret) {
        console.error('F1キーの登録に失敗しました');
    }

    console.log('VoiceType started. Press F1 to start/stop recording.');
});

app.on('will-quit', () => {
    globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// IPC handlers
ipcMain.handle('get-recording-state', () => isRecording);

// 無音検出による自動停止
ipcMain.on('auto-stop', () => {
    if (isRecording) {
        console.log('Auto-stopping due to silence detection');
        isRecording = false;
        mainWindow.webContents.send('recording-state', 'processing');
        mainWindow.webContents.send('stop-recording');
    }
});

