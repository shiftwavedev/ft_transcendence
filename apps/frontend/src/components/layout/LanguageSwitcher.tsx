import { useEffect, useRef, useState } from 'react';

import type { Language } from '../../contexts/LanguageContext';
import { useTranslation } from '../../hooks/useTranslation';

interface LanguageOption {
  code: Language;
  label: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'es', label: 'ES' },
];

/**
 * Language switcher dropdown component
 */
export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { language, setLanguage } = useTranslation();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`.trim()}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-md bg-game-surface border border-game-border text-sm font-medium text-game-primary hover:bg-game-elevated transition-colors shadow-sm"
      >
        <span>{language.toUpperCase()}</span>
        <span className="text-game-muted">▼</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-game-surface border border-game-border rounded-md shadow-lg z-50">
          {LANGUAGES.map((lang, index) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleLanguageChange(lang.code)}
              className={`w-full flex items-center gap-3 px-4 py-2 text-sm text-left transition-colors ${
                language === lang.code
                  ? 'bg-game-elevated text-game-accent font-medium'
                  : 'text-game-primary hover:bg-game-elevated'
              } ${index === 0 ? 'rounded-t-md' : ''} ${index === LANGUAGES.length - 1 ? 'rounded-b-md' : ''}`}
            >
              <span>{lang.label}</span>
              {language === lang.code && <span className="ml-auto text-game-accent">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
