import { createContext, useState, useMemo, useCallback, useEffect, type ReactNode } from 'react';

import { en, es, fr } from '../translate/locales';

export type Language = 'en' | 'fr' | 'es';

const translations = {
  en,
  fr,
  es,
} as const;

const SUPPORTED_LANGUAGES: Language[] = ['en', 'fr', 'es'];

function isValidLanguage(lang: string | null): lang is Language {
  return lang !== null && SUPPORTED_LANGUAGES.includes(lang as Language);
}

function getInitialLanguage(): Language {
  const storedLanguage = localStorage.getItem('language') as Language | null;
  const browserLanguage = navigator.language.split('-')[0] as Language;

  if (isValidLanguage(storedLanguage)) {
    return storedLanguage;
  }
  if (isValidLanguage(browserLanguage)) {
    return browserLanguage;
  }
  return 'fr';
}

/**
 * Get a nested value from a translation object using dot notation
 */
function getNestedValue(
  translationObj: Record<string, unknown>,
  keyPath: string[]
): string | string[] | null {
  let value: unknown = translationObj;

  for (const key of keyPath) {
    if (value && typeof value === 'object' && key in value) {
      value = (value as Record<string, unknown>)[key];
    } else {
      return null;
    }
  }

  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
    return value as string[];
  }
  return null;
}

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string>) => string;
  tArray: (key: string) => string[];
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);

interface LanguageProviderProps {
  children: ReactNode;
}

/**
 * Language provider component for i18n support
 */
export function LanguageProvider({ children }: LanguageProviderProps) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  // Keep <html lang="…"> in sync with the active language
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    if (isValidLanguage(lang)) {
      setLanguageState(lang);
      localStorage.setItem('language', lang);
    }
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string>): string => {
      const keyPath = key.split('.');

      let translation = getNestedValue(translations[language] as Record<string, unknown>, keyPath);

      if (translation === null && language !== 'fr') {
        translation = getNestedValue(translations.fr as Record<string, unknown>, keyPath);
      }

      if (translation === null) {
        console.warn(`Translation key not found: "${key}"`);
        return key;
      }

      if (Array.isArray(translation)) {
        console.warn(`Translation key "${key}" is an array — use tArray() instead`);
        return key;
      }

      if (params) {
        return translation.replace(/\{(\w+)\}/g, (_, paramKey) => {
          return params[paramKey] || `{${paramKey}}`;
        });
      }

      return translation;
    },
    [language]
  );

  const tArray = useCallback(
    (key: string): string[] => {
      const keyPath = key.split('.');

      let translation = getNestedValue(translations[language] as Record<string, unknown>, keyPath);

      if (translation === null && language !== 'fr') {
        translation = getNestedValue(translations.fr as Record<string, unknown>, keyPath);
      }

      if (translation === null) {
        console.warn(`Translation key not found: "${key}"`);
        return [];
      }

      if (Array.isArray(translation)) {
        return translation;
      }

      return [translation];
    },
    [language]
  );

  const value: LanguageContextValue = useMemo(
    () => ({ language, setLanguage, t, tArray }),
    [language, setLanguage, t, tArray]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
