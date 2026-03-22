import { useEffect } from 'react';

import type { Language } from '../../contexts/LanguageContext';
import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';

const VALID_LANGUAGES: Language[] = ['en', 'fr', 'es'];

/**
 * Syncs the app language with the authenticated user's language preference.
 * Renders nothing — side-effect only.
 */
export function LanguageSyncBridge() {
  const { user } = useAuth();
  const { setLanguage } = useTranslation();

  useEffect(() => {
    if (user?.language && VALID_LANGUAGES.includes(user.language as Language)) {
      setLanguage(user.language as Language);
    }
  }, [user?.language, setLanguage]);

  return null;
}
