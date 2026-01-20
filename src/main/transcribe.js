const { createClient } = require('@deepgram/sdk');
const fs = require('fs');
const path = require('path');

// 環境変数からAPIキーを取得
const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY || '';

// 日本語テキストの後処理（句読点と改行の調整、不要なスペース削除）
function postProcessJapanese(text) {
    if (!text) return text;

    let processed = text;

    // 日本語文字間の半角スペースを除去
    // ひらがな、カタカナ、漢字、日本語句読点の間のスペースを削除
    const japanesePattern = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\u3000-\u303F]/;

    // 日本語文字 + スペース + 日本語文字 のパターンを繰り返し処理
    let prev = '';
    while (prev !== processed) {
        prev = processed;
        processed = processed.replace(
            /([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\u3000-\u303F、。！？「」『』（）])\s+([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\u3000-\u303F、。！？「」『』（）])/g,
            '$1$2'
        );
    }

    // 句読点の正規化
    processed = processed
        .replace(/、+/g, '、')  // 連続した読点を1つに
        .replace(/。+/g, '。')  // 連続した句点を1つに
        .trim();

    // 日本語の句読点がない場合、簡易的に追加
    // 文末パターンに句点を追加（ただし既に句読点がある場合は追加しない）
    if (!processed.match(/[。？！]$/)) {
        // 疑問形の文末
        if (processed.match(/(か|かな|ですか|ますか|でしょうか|のか|かね|かしら)$/)) {
            processed += '？';
        }
        // 通常の文末（最後の文字が日本語の場合のみ）
        else if (processed.match(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]$/)) {
            processed += '。';
        }
    }

    return processed;
}

async function transcribe(audioBuffer) {
    if (!DEEPGRAM_API_KEY) {
        throw new Error('DEEPGRAM_API_KEY environment variable is not set');
    }

    const deepgram = createClient(DEEPGRAM_API_KEY);

    try {
        const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
            audioBuffer,
            {
                model: 'nova-2',
                language: 'ja',
                smart_format: true,
                punctuate: true,
                paragraphs: true,  // 段落検出を有効化
                utterances: true   // 発話単位の検出を有効化
            }
        );

        if (error) {
            throw error;
        }

        // 発話単位（utterances）がある場合はそれを使用
        let transcript = '';
        if (result?.results?.utterances && result.results.utterances.length > 0) {
            transcript = result.results.utterances
                .map(u => u.transcript)
                .join('\n');
        } else {
            transcript = result?.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
        }

        // 後処理を適用
        transcript = postProcessJapanese(transcript);

        console.log('Transcription result:', transcript);
        return transcript;
    } catch (error) {
        console.error('Deepgram transcription error:', error);
        throw error;
    }
}

module.exports = { transcribe };

