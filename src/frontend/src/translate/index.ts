import { en, fr, es } from './locales';

export type Language = 'en' | 'fr' | 'es';

const translations = {
  en,
  fr,
  es,
} as const;

const storedLanguage = localStorage.getItem('language') as Language | null;
const browserLanguage = navigator.language.split('-')[0] as Language;

const SUPPORTED_LANGUAGES: Language[] = ['en', 'fr', 'es'];

function isValidLanguage(lang: string | null): lang is Language {
  return lang !== null && SUPPORTED_LANGUAGES.includes(lang as Language);
}

let currentLanguage: Language = 'fr';

// Priority: storedLanguage > browserLanguage > default ('fr')
if (isValidLanguage(storedLanguage)) {
  currentLanguage = storedLanguage;
} else if (storedLanguage === null && isValidLanguage(browserLanguage)) {
  currentLanguage = browserLanguage;
}

/**
 * Get a nested value from a translation object using dot notation
 * @param translationObj - The translation object to search in
 * @param keyPath - Array of keys representing the path (e.g., ['nav', 'home'])
 * @returns The value if found, null otherwise
 */
function getNestedValue(translationObj: Record<string, unknown>, keyPath: string[]): string | null {
  let value: unknown = translationObj;

  for (const key of keyPath) {
    if (value && typeof value === 'object' && key in value) {
      value = (value as Record<string, unknown>)[key];
    } else {
      return null;
    }
  }

  return typeof value === 'string' ? value : null;
}

/**
 * Get translation for a key
 * Tries current language first, then falls back to French, then returns the key if not found
 */
export function translate(key: string, params?: Record<string, string>): string {
  const keyPath = key.split('.');

  // Try current language first
  let translation = getNestedValue(
    translations[currentLanguage] as Record<string, unknown>,
    keyPath
  );

  // Fallback to French if not found in current language
  if (translation === null && currentLanguage !== 'fr') {
    translation = getNestedValue(translations.fr as Record<string, unknown>, keyPath);
  }

  // If still not found, return the key as fallback
  if (translation === null) {
    console.warn(`Translation key not found: "${key}"`);
    return key;
  }

  // Replace placeholders if provided
  if (params) {
    return translation.replace(/\{(\w+)\}/g, (_, paramKey) => {
      return params[paramKey] || `{${paramKey}}`;
    });
  }

  return translation;
}

/**
 * Set current language
 */
export function setLanguage(lang: Language): void {
  if (isValidLanguage(lang)) {
    currentLanguage = lang;
    localStorage.setItem('language', lang);
    window.dispatchEvent(new CustomEvent('languagechange', { detail: lang }));
  }
}

/**
 * Get current language
 */
export function getLanguage(): Language {
  return currentLanguage;
}
