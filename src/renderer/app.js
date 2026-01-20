const container = document.querySelector('.container');
const statusText = document.getElementById('statusText');

const stateMessages = {
    idle: '待機中',
    recording: '録音中...',
    processing: '処理中...',
    error: 'エラー'
};

let mediaRecorder = null;
let audioChunks = [];
let audioContext = null;
let analyser = null;
let silenceTimer = null;
let lastSoundTime = null;

const SILENCE_THRESHOLD = 10; // 音量閾値（0-255）
const SILENCE_DURATION = 3000; // 無音判定時間（3秒）

// 状態変更を受け取る
window.voiceType.onRecordingState((state) => {
    // 既存のクラスを削除
    container.classList.remove('idle', 'recording', 'processing', 'error');

    // 新しい状態クラスを追加
    container.classList.add(state);

    // テキストを更新
    statusText.textContent = stateMessages[state] || state;
});

// 無音検出を開始
function startSilenceDetection(stream) {
    audioContext = new AudioContext();
    analyser = audioContext.createAnalyser();
    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    analyser.fftSize = 256;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    lastSoundTime = Date.now();

    function checkAudioLevel() {
        if (!analyser) return;

        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;

        if (average > SILENCE_THRESHOLD) {
            // 音声が検出された
            lastSoundTime = Date.now();
        } else {
            // 無音状態
            const silenceDuration = Date.now() - lastSoundTime;
            if (silenceDuration >= SILENCE_DURATION && mediaRecorder && mediaRecorder.state === 'recording') {
                console.log('5秒間無音のため自動停止');
                // 自動停止をトリガー
                window.voiceType.sendAutoStop();
                return;
            }
        }

        silenceTimer = requestAnimationFrame(checkAudioLevel);
    }

    checkAudioLevel();
}

// 無音検出を停止
function stopSilenceDetection() {
    if (silenceTimer) {
        cancelAnimationFrame(silenceTimer);
        silenceTimer = null;
    }
    if (audioContext) {
        audioContext.close();
        audioContext = null;
    }
    analyser = null;
}

// 録音開始
window.voiceType.onStartRecording(async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
                channelCount: 1,
                sampleRate: 16000
            }
        });

        audioChunks = [];
        mediaRecorder = new MediaRecorder(stream, {
            mimeType: 'audio/webm;codecs=opus'
        });

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                audioChunks.push(event.data);
            }
        };

        mediaRecorder.start(100); // 100msごとにデータを収集

        // 無音検出を開始
        startSilenceDetection(stream);

        console.log('Recording started');
    } catch (error) {
        console.error('Failed to start recording:', error);
    }
});

// 録音停止
window.voiceType.onStopRecording(async () => {
    // 無音検出を停止
    stopSilenceDetection();

    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();

        // MediaRecorderが停止するのを待つ
        await new Promise(resolve => {
            mediaRecorder.onstop = resolve;
        });

        // 音声データを結合してメインプロセスに送信
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        const arrayBuffer = await audioBlob.arrayBuffer();

        console.log('Sending audio data:', arrayBuffer.byteLength, 'bytes');
        window.voiceType.sendAudioData(arrayBuffer);

        // ストリームを停止
        mediaRecorder.stream.getTracks().forEach(track => track.stop());
        mediaRecorder = null;
    }
});

// 初期状態を設定
container.classList.add('idle');
