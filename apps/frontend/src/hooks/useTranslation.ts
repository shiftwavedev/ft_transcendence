import { useContext } from 'react';

import { LanguageContext } from '../contexts/LanguageContext';

/**
 * Hook for accessing translation functions and current language
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { t, language, setLanguage } = useTranslation();
 *   return <h1>{t('nav.home')}</h1>;
 * }
 * ```
 */
export function useTranslation() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }

  return context;
}
