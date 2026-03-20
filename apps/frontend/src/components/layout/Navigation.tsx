import { Link } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';

import { ThemeToggle } from '../ui/ThemeToggle';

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
      <div className="w-full mx-auto max-w-screen-xl flex items-center px-4 sm:px-6 py-3 sm:py-4">
        {/* Left: Logo */}
        <div className="flex-1">
          <Link
            to="/"
            className="flex items-center font-display font-bold tracking-widest text-game-accent hover:text-[var(--color-accent-primary-hover)] transition-colors text-base"
          >
            TTT
          </Link>
        </div>

        {/* Center: Nav links (desktop) */}
        <div className="hidden lg:flex flex-1 justify-center">
          <nav className="flex gap-4">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} to={link.href} className={NAV_LINK_CSS}>
                {t(link.translationKey)}
              </Link>
            ))}
            {isAdmin && (
              <Link to="/admin/dashboard" className={NAV_LINK_CSS}>
                {t('admin.navLink')}
              </Link>
            )}
          </nav>
        </div>

        {/* Right: Auth + Language (desktop) | Mobile menu (mobile) */}
        <div className="flex-1 flex justify-end items-center gap-2 sm:gap-4">
          {/* Desktop */}
          <div className="hidden lg:flex items-center gap-4">
            <LanguageSwitcher />
            <ThemeToggle />
            {isAuthenticated ? <UserMenu /> : <AuthLinks />}
          </div>

          {/* Mobile */}
          <MobileMenu navLinks={NAV_LINKS} />
        </div>
      </div>
    </nav>
  );
}
