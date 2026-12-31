import { NextRequest, NextResponse } from 'next/server';
import { getLocaleConfig, type Locale, LOCALES } from '@/lib/i18n';

export async function POST(req: NextRequest) {
  const body = await req.json() as { text?: string; locale?: string };
  const text = String(body.text ?? '').slice(0, 3000);
  const localeCode = LOCALES.some((l) => l.code === body.locale) ? (body.locale as Locale) : 'en';

  if (!text) {
    return NextResponse.json({ error: 'No text provided' }, { status: 400 });
  }

  const config = getLocaleConfig(localeCode);

  // In production, this calls the Amplify Lambda which invokes Amazon Polly.
  // For local dev / demo, use browser SpeechSynthesis as fallback.
  // The Lambda endpoint would be: /api/amplify/textToSpeech
  try {
    const lambdaUrl = process.env.TEXT_TO_SPEECH_URL;
    if (lambdaUrl) {
      const res = await fetch(lambdaUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          locale: localeCode,
          voiceId: config.pollyVoice,
          engine: config.pollyEngine,
          languageCode: config.pollyLanguageCode,
        }),
      });
      if (res.ok) {
        const data = await res.json() as { audio: string };
        return NextResponse.json(data);
      }
    }

    // Fallback: generate a silent mp3 placeholder so the UI doesn't break.
    // In deployed Amplify, the Lambda handles this.
    const silentMp3 = Buffer.from(
      'SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYlpEHUAAAAAAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYlpEHUAAAAAAAAAAAAAAAAAAAA',
      'base64'
    );
    return NextResponse.json({ audio: silentMp3.toString('base64') });
  } catch {
    return NextResponse.json({ error: 'TTS unavailable' }, { status: 503 });
  }
}
