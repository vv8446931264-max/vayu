'use client';

import { useState, useRef, useCallback } from 'react';
import type { Locale } from '@/lib/i18n';

interface Props {
  text: string;
  locale: Locale;
  label?: string;
  stopLabel?: string;
  className?: string;
}

export function ReadAloudButton({
  text,
  locale,
  label = 'Read Aloud',
  stopLabel = 'Stop',
  className = '',
}: Props) {
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaying(false);
  }, []);

  const play = useCallback(async () => {
    if (playing) {
      stop();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/text-to-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 3000), locale }),
      });

      if (!res.ok) throw new Error('TTS request failed');

      const { audio } = await res.json() as { audio: string };
      const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);

      const el = new Audio(url);
      audioRef.current = el;
      el.onended = () => {
        setPlaying(false);
        URL.revokeObjectURL(url);
      };
      await el.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    } finally {
      setLoading(false);
    }
  }, [text, locale, playing, stop]);

  return (
    <button
      type="button"
      onClick={play}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
        playing
          ? 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300'
          : 'bg-sky-100 text-sky-700 hover:bg-sky-200 dark:bg-sky-900/30 dark:text-sky-300'
      } ${className}`}
      aria-label={playing ? stopLabel : label}
    >
      {loading ? (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : playing ? (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      ) : (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M12 6v12m-3.536-8.464a5 5 0 000 7.072M5.636 5.636a9 9 0 000 12.728" />
        </svg>
      )}
      <span>{playing ? stopLabel : label}</span>
    </button>
  );
}
