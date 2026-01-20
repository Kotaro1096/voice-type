const { clipboard } = require('electron');

async function typeText(text) {
    if (!text || text.trim() === '') {
        return;
    }

    try {
        // 現在のクリップボード内容を保存
        const originalClipboard = clipboard.readText();

        // テキストをクリップボードにコピー
        clipboard.writeText(text);

        // PowerShell/AppleScriptでCtrl+V/Cmd+Vを送信
        const { exec } = require('child_process');

        if (process.platform === 'darwin') {
            // macOS: AppleScriptでCmd+Vを送信
            exec(`osascript -e 'tell application "System Events" to keystroke "v" using command down'`);
        } else {
            // Windows: PowerShellでCtrl+Vを送信
            const script = `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('^v')`;
            exec(`powershell -NoProfile -Command "${script}"`, (error) => {
                if (error) {
                    console.error('SendKeys error:', error);
                }
            });
        }

        // 少し待ってから元のクリップボード内容を復元
        setTimeout(() => {
            if (originalClipboard) {
                clipboard.writeText(originalClipboard);
            }
        }, 500);

        console.log('Text pasted successfully:', text.substring(0, 50) + (text.length > 50 ? '...' : ''));
    } catch (error) {
        console.error('Error pasting text:', error);
        throw error;
    }
}

module.exports = { typeText };
