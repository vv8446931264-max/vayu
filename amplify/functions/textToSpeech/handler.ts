import { PollyClient, SynthesizeSpeechCommand } from '@aws-sdk/client-polly';

interface TtsEvent {
  text: string;
  locale: string;
  voiceId?: string;
  engine?: 'neural' | 'standard';
  languageCode?: string;
}

const VOICE_MAP: Record<string, { VoiceId: string; Engine: 'neural' | 'standard'; LanguageCode: string }> = {
  en: { VoiceId: 'Joanna', Engine: 'neural', LanguageCode: 'en-US' },
  hi: { VoiceId: 'Kajal', Engine: 'neural', LanguageCode: 'hi-IN' },
  es: { VoiceId: 'Lupe', Engine: 'neural', LanguageCode: 'es-US' },
  pt: { VoiceId: 'Camila', Engine: 'neural', LanguageCode: 'pt-BR' },
  fr: { VoiceId: 'Lea', Engine: 'neural', LanguageCode: 'fr-FR' },
  zh: { VoiceId: 'Zhiyu', Engine: 'neural', LanguageCode: 'cmn-CN' },
  bn: { VoiceId: 'Aditi', Engine: 'standard', LanguageCode: 'hi-IN' },
  ta: { VoiceId: 'Aditi', Engine: 'standard', LanguageCode: 'hi-IN' },
  te: { VoiceId: 'Aditi', Engine: 'standard', LanguageCode: 'hi-IN' },
  mr: { VoiceId: 'Aditi', Engine: 'standard', LanguageCode: 'hi-IN' },
  pa: { VoiceId: 'Aditi', Engine: 'standard', LanguageCode: 'hi-IN' },
};

export const handler = async (event: TtsEvent): Promise<{ audio: string; contentType: string }> => {
  const polly = new PollyClient({ region: process.env.AWS_REGION ?? 'us-east-1' });

  const voice = VOICE_MAP[event.locale] ?? VOICE_MAP.en;
  const voiceId = event.voiceId ?? voice.VoiceId;
  const engine = event.engine ?? voice.Engine;
  const languageCode = event.languageCode ?? voice.LanguageCode;

  const truncated = event.text.slice(0, 3000);

  const command = new SynthesizeSpeechCommand({
    Text: truncated,
    OutputFormat: 'mp3',
    VoiceId: voiceId,
    Engine: engine,
    LanguageCode: languageCode,
  });

  const response = await polly.send(command);
  const audioBuffer = await response.AudioStream?.transformToByteArray();

  if (!audioBuffer) {
    throw new Error('Polly returned no audio stream');
  }

  return {
    audio: Buffer.from(audioBuffer).toString('base64'),
    contentType: 'audio/mpeg',
  };
};
