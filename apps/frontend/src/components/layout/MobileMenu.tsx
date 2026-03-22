import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import type { Language } from '../../contexts/LanguageContext';
import { useAuth } from '../../hooks/useAuth';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useTranslation } from '../../hooks/useTranslation';
import { useTheme } from '../../hooks/useTheme';

interface NavLink {
  href: string;
  translationKey: string;
}

interface MobileMenuProps {
  navLinks: NavLink[];
  className?: string;
}

const ITEM_CSS =
  'block px-4 py-2 text-sm font-medium text-game-secondary hover:text-game-primary hover:bg-game-elevated transition-colors border-b border-game-border last:border-b-0';

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'es', label: 'ES' },
];

/**
 * Mobile navigation menu with hamburger toggle
 */
export function MobileMenu({ navLinks, className = '' }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { user, isAuthenticated, isLoading, logout, isLoggingOut } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEscapeKey(closeMenu, isOpen);
  useFocusTrap(containerRef, isOpen);

  const handleLogout = async () => {
    await logout();
    closeMenu();
    navigate('/login');
  };

  const handleLanguageChange = (lang: Language) => {
    if (language !== lang) {
      setLanguage(lang);
    }
    closeMenu();
  };

  return (
    <div ref={containerRef} className={`lg:hidden ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-md text-game-secondary hover:text-game-primary hover:bg-game-elevated transition-colors"
        aria-label="Toggle menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <span className="text-xl" aria-hidden="true">
          {isOpen ? '✕' : '☰'}
        </span>
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-4 top-full mt-2 w-48 bg-game-surface border border-game-border rounded-lg shadow-lg z-50"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              to={link.href}
              role="menuitem"
              onClick={closeMenu}
              className={ITEM_CSS}
            >
              {t(link.translationKey)}
            </Link>
          ))}

          <div className="border-t border-game-border">
            {isLoading ? (
              <span className={ITEM_CSS}>{t('pages.home.loading')}</span>
            ) : isAuthenticated && user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    role="menuitem"
                    onClick={closeMenu}
                    className={ITEM_CSS}
                  >
                    {t('admin.navLink')}
                  </Link>
                )}
                <Link
                  to={`/users/${user.username}`}
                  role="menuitem"
                  onClick={closeMenu}
                  className={ITEM_CSS}
                >
                  {t('connection.myProfile')}
                </Link>
                <Link to="/profile" role="menuitem" onClick={closeMenu} className={ITEM_CSS}>
                  {t('connection.settings')}
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className={`w-full text-left ${ITEM_CSS}`}
                >
                  {isLoggingOut ? `${t('connection.logout')}...` : t('connection.logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" role="menuitem" onClick={closeMenu} className={ITEM_CSS}>
                  {t('connection.login')}
                </Link>
                <Link to="/register" role="menuitem" onClick={closeMenu} className={ITEM_CSS}>
                  {t('connection.register')}
                </Link>
              </>
            )}
          </div>

          <div className="border-t border-game-border">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                role="menuitem"
                onClick={() => handleLanguageChange(lang.code)}
                className={`w-full text-left ${ITEM_CSS} ${language === lang.code ? 'bg-game-elevated text-game-accent font-medium' : ''}`}
              >
                {lang.label}
              </button>
            ))}
          </div>

          <div className="border-t border-game-border">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                toggleTheme();
                closeMenu();
              }}
              className={`w-full text-left ${ITEM_CSS}`}
            >
              {theme === 'dark' ? '☀ Light mode' : '☾ Dark mode'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
