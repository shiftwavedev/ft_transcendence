import { Link } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';

import { AuthLinks } from './AuthLinks';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MobileMenu } from './MobileMenu';

interface NavLink {
  href: string;
  translationKey: string;
}

const NAV_LINKS: NavLink[] = [
  { href: '/', translationKey: 'nav.home' },
  { href: '/about', translationKey: 'nav.about' },
];

const NAV_LINK_CSS =
  'px-3 sm:px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:underline transition-colors whitespace-nowrap';

/**
 * Main navigation bar with logo, links, auth, and language switcher
 */
export function Navigation({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  return (
    <nav
      className={`bg-gray-50 rounded-lg shadow-sm border border-gray-200 m-4 relative ${className}`.trim()}
    >
      <div className="w-full mx-auto max-w-screen-xl flex items-center px-4 sm:px-6 py-3 sm:py-4">
        {/* Left: Logo */}
        <div className="flex-1">
          <Link
            to="/"
            className="flex items-center text-xl font-bold text-gray-700 hover:text-gray-900 transition-colors"
          >
            🏓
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
            <AuthLinks />
            <LanguageSwitcher />
          </div>

          {/* Mobile */}
          <MobileMenu navLinks={NAV_LINKS} />
        </div>
      </div>
    </nav>
  );
}
