import type { Locale } from '../index';
import type { TranslationKeys } from './en';
import { en } from './en';
import { hi } from './hi';
import { bn } from './bn';
import { ta } from './ta';
import { te } from './te';
import { mr } from './mr';
import { pa } from './pa';
import { es } from './es';
import { pt } from './pt';
import { fr } from './fr';
import { zh } from './zh';

export const translations: Record<Locale, TranslationKeys> = {
  en,
  hi,
  bn,
  ta,
  te,
  mr,
  pa,
  es,
  pt,
  fr,
  zh,
};

export function getTranslation(locale: Locale): TranslationKeys {
  return translations[locale] ?? translations.en;
}

export type { TranslationKeys };
