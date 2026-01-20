# VoiceType

音声入力ツール - F1キーで音声認識を開始し、任意のアプリケーションにテキストを入力

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Deepgram APIキーの設定

環境変数 `DEEPGRAM_API_KEY` を設定してください。

**Windows (PowerShell):**
```powershell
$env:DEEPGRAM_API_KEY = "your-api-key-here"
```

**Mac/Linux:**
```bash
export DEEPGRAM_API_KEY="your-api-key-here"
```

または、プロジェクトルートに `.env` ファイルを作成:
```
DEEPGRAM_API_KEY=your-api-key-here
```

### 3. アプリケーションの起動

```bash
npm start
```

## 使い方

1. アプリを起動（システムトレイに常駐）
2. 任意のアプリケーション（メモ帳、ブラウザ、VSCodeなど）でテキスト入力欄にカーソルを置く
3. **F1キー**を押して録音開始
4. 話す
5. **F1キー**を再度押して録音停止
6. 認識されたテキストが自動的に入力される

## ビルド

### Windows
```bash
npm run build:win
```

### Mac
```bash
npm run build:mac
```

## 技術スタック

- Electron (デスクトップアプリ)
- Deepgram Nova-2 (日本語音声認識)
- Web Audio API (音声録音)
