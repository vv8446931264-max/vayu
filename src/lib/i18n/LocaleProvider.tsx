'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { type Locale, DEFAULT_LOCALE, detectBrowserLocale, getLocaleConfig } from './index';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
});

const STORAGE_KEY = 'vayu-locale';

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  const stored = localStorage.getItem(STORAGE_KEY) as Locale | null;
  if (stored) return stored;
  return detectBrowserLocale();
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setLocaleState(getInitialLocale());
    setMounted(true);
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem(STORAGE_KEY, newLocale);
    const config = getLocaleConfig(newLocale);
    document.documentElement.lang = newLocale;
    document.documentElement.dir = config.dir;
  }, []);

  useEffect(() => {
    if (mounted) {
      const config = getLocaleConfig(locale);
      document.documentElement.lang = locale;
      document.documentElement.dir = config.dir;
    }
  }, [locale, mounted]);

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
