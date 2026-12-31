'use client';

import { useCallback } from 'react';
import { useLocale } from './LocaleProvider';
import { getTranslation } from './translations';
import { en } from './translations/en';
import type { Locale } from './index';

type NestedKeyOf<T, Prefix extends string = ''> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends readonly string[]
        ? `${Prefix}${K}`
        : T[K] extends object
          ? NestedKeyOf<T[K], `${Prefix}${K}.`> | `${Prefix}${K}`
          : `${Prefix}${K}`;
    }[keyof T & string]
  : never;

export type TranslationKey = NestedKeyOf<typeof en>;

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function interpolate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] != null ? String(params[key]) : `{${key}}`,
  );
}

export function useTranslation() {
  const { locale, setLocale } = useLocale();
  const strings = getTranslation(locale);
  const fallback = en;

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      let value = getNestedValue(strings as unknown as Record<string, unknown>, key);
      if (value === undefined || value === null) {
        value = getNestedValue(fallback as unknown as Record<string, unknown>, key);
      }
      if (typeof value === 'string') {
        return interpolate(value, params);
      }
      return key;
    },
    [strings, fallback],
  );

  const tArray = useCallback(
    (key: string): readonly string[] => {
      let value = getNestedValue(strings as unknown as Record<string, unknown>, key);
      if (!Array.isArray(value)) {
        value = getNestedValue(fallback as unknown as Record<string, unknown>, key);
      }
      return Array.isArray(value) ? (value as readonly string[]) : [];
    },
    [strings, fallback],
  );

  return { t, tArray, locale, setLocale: setLocale as (l: Locale) => void };
}
