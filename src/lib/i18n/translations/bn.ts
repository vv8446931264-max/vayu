// TODO: Full Bengali (বাংলা) translation — currently falls back to English
import { en, type TranslationKeys } from './en';

export const bn: TranslationKeys = {
  ...en,
  app: {
    ...en.app,
    tagline: en.app.tagline,
  },
};
