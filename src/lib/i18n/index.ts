export type Locale =
  | 'en'
  | 'hi'
  | 'bn'
  | 'ta'
  | 'te'
  | 'mr'
  | 'pa'
  | 'es'
  | 'pt'
  | 'fr'
  | 'zh';

export interface LocaleConfig {
  code: Locale;
  name: string;
  nativeName: string;
  pollyVoice: string;
  pollyEngine: 'neural' | 'standard';
  pollyLanguageCode: string;
  dir: 'ltr' | 'rtl';
}

export const LOCALES: LocaleConfig[] = [
  { code: 'en', name: 'English', nativeName: 'English', pollyVoice: 'Joanna', pollyEngine: 'neural', pollyLanguageCode: 'en-US', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', pollyVoice: 'Kajal', pollyEngine: 'neural', pollyLanguageCode: 'hi-IN', dir: 'ltr' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', pollyVoice: 'Aditi', pollyEngine: 'standard', pollyLanguageCode: 'hi-IN', dir: 'ltr' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', pollyVoice: 'Aditi', pollyEngine: 'standard', pollyLanguageCode: 'hi-IN', dir: 'ltr' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', pollyVoice: 'Aditi', pollyEngine: 'standard', pollyLanguageCode: 'hi-IN', dir: 'ltr' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', pollyVoice: 'Aditi', pollyEngine: 'standard', pollyLanguageCode: 'hi-IN', dir: 'ltr' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', pollyVoice: 'Aditi', pollyEngine: 'standard', pollyLanguageCode: 'hi-IN', dir: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', pollyVoice: 'Lupe', pollyEngine: 'neural', pollyLanguageCode: 'es-US', dir: 'ltr' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', pollyVoice: 'Camila', pollyEngine: 'neural', pollyLanguageCode: 'pt-BR', dir: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', pollyVoice: 'Lea', pollyEngine: 'neural', pollyLanguageCode: 'fr-FR', dir: 'ltr' },
  { code: 'zh', name: 'Mandarin', nativeName: '中文', pollyVoice: 'Zhiyu', pollyEngine: 'neural', pollyLanguageCode: 'cmn-CN', dir: 'ltr' },
];

export const DEFAULT_LOCALE: Locale = 'en';

import { en, type TranslationKeys } from './translations/en';
import { hi } from './translations/hi';
import { es } from './translations/es';
import { fr } from './translations/fr';
import { zh } from './translations/zh';
import { bn } from './translations/bn';
import { ta } from './translations/ta';
import { te } from './translations/te';
import { mr } from './translations/mr';
import { pa } from './translations/pa';
import { pt } from './translations/pt';

export type { TranslationKeys };

const TRANSLATIONS: Record<Locale, TranslationKeys> = {
  en, hi, es, fr, zh, bn, ta, te, mr, pa, pt,
};

export function getTranslations(locale: Locale): TranslationKeys {
  return TRANSLATIONS[locale] ?? en;
}

export function getLocaleConfig(code: Locale): LocaleConfig {
  return LOCALES.find((l) => l.code === code) ?? LOCALES[0];
}

export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return DEFAULT_LOCALE;
  const browserLang = navigator.language?.split('-')[0] as Locale;
  return LOCALES.some((l) => l.code === browserLang) ? browserLang : DEFAULT_LOCALE;
}
