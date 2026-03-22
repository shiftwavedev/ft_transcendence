import { Link } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';

import { ThemeToggle } from '../ui/ThemeToggle';
import { TttLogo } from '../ui/TttLogo';

import { AuthLinks } from './AuthLinks';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MobileMenu } from './MobileMenu';
import { UserMenu } from './UserMenu';

interface NavLink {
  href: string;
  translationKey: string;
}

const NAV_LINKS: NavLink[] = [{ href: '/', translationKey: 'nav.home' }];

const NAV_LINK_CSS =
  'px-3 sm:px-4 py-2 text-sm font-medium text-game-secondary hover:text-game-primary hover:underline transition-colors whitespace-nowrap';

/**
 * Main navigation bar with logo, links, auth, and language switcher
 */
export function Navigation({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <nav
      className={`bg-game-surface rounded-lg shadow-sm border border-game-border m-4 relative ${className}`.trim()}
    >
      <div className="w-full mx-auto max-w-screen-xl flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] px-4 sm:px-6 py-3 sm:py-4">
        {/* Left: Logo */}
        <div className="flex items-center">
          <Link
            to="/"
            aria-label="Home"
            className="flex items-center hover:opacity-80 transition-opacity"
          >
            <TttLogo size={28} />
          </Link>
        </div>

        {/* Center: Nav links (desktop only) */}
        <div className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} to={link.href} className={NAV_LINK_CSS}>
              {t(link.translationKey)}
            </Link>
          ))}
          {isAuthenticated && (
            <Link to="/game" className={NAV_LINK_CSS}>
              {t('nav.game')}
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin/dashboard" className={NAV_LINK_CSS}>
              {t('admin.navLink')}
            </Link>
          )}
        </div>

        {/* Right */}
        <div className="flex items-center justify-end gap-3">
          {/* Desktop */}
          <div className="hidden lg:flex items-center gap-3">
            {isAuthenticated ? <UserMenu /> : <AuthLinks />}
            {!isAuthenticated && <LanguageSwitcher />}
            <ThemeToggle />
          </div>

          {/* Mobile: avatar + theme when connected, hamburger when not */}
          <div className="flex lg:hidden items-center gap-2">
            {isAuthenticated ? (
              <>
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('toggle-chat'))}
                  aria-label="Chat"
                  className="w-8 h-8 flex items-center justify-center text-game-secondary hover:text-game-primary rounded-lg transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                </button>
                <UserMenu />
              </>
            ) : (
              <MobileMenu navLinks={NAV_LINKS} />
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
