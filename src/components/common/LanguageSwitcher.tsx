'use client';

import { useState, useRef, useEffect } from 'react';
import { LOCALES, type Locale } from '@/lib/i18n';

interface Props {
  value: Locale;
  onChange: (locale: Locale) => void;
}

export function LanguageSwitcher({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const current = LOCALES.find((l) => l.code === value) ?? LOCALES[0];

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
        aria-label={`Switch language. Current: ${current.name}`}
      >
        <span className="text-base" aria-hidden="true">🌐</span>
        <span>{current.nativeName}</span>
        <svg className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-1 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
          {LOCALES.map((locale) => (
            <button
              key={locale.code}
              type="button"
              onClick={() => {
                onChange(locale.code);
                setOpen(false);
                document.documentElement.lang = locale.code;
              }}
              className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition hover:bg-sky-50 dark:hover:bg-sky-900/30 ${
                locale.code === value
                  ? 'bg-sky-50 font-semibold text-sky-700 dark:bg-sky-900/30 dark:text-sky-300'
                  : 'text-gray-700 dark:text-gray-200'
              }`}
            >
              <span className="w-20 font-medium">{locale.nativeName}</span>
              <span className="text-xs text-gray-400">{locale.name}</span>
              {locale.code === value && (
                <svg className="ml-auto h-4 w-4 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
