import { Link } from 'react-router-dom';

import { useTranslation } from '../../hooks/useTranslation';

interface FooterLink {
  href: string;
  key: string;
  external?: boolean;
}

const FOOTER_LINKS: FooterLink[] = [
  { href: '/about', key: 'footer.about' },
  { href: '/privacy', key: 'footer.privacyPolicy' },
  { href: '/terms', key: 'footer.termsOfService' },
  {
    href: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
    key: 'footer.licensing',
    external: true,
  },
];

/**
 * Application footer with copyright and navigation links
 */
export function Footer({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className={`bg-game-surface rounded-lg shadow-sm border border-game-border m-4 ${className}`.trim()}
    >
      <div className="w-full mx-auto max-w-screen-xl p-4 md:flex md:items-center md:justify-between">
        <span className="text-sm text-game-secondary sm:text-center">
          © {currentYear}{' '}
          <Link to="/" className="hover:underline font-semibold">
            ft_transcendence™
          </Link>
          . All Rights Reserved.
        </span>

        <ul className="flex flex-wrap items-center mt-3 text-sm font-medium text-game-secondary sm:mt-0">
          {FOOTER_LINKS.map((link, index) => (
            <li key={link.href}>
              {link.external ? (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={
                    index === FOOTER_LINKS.length - 1
                      ? 'hover:underline'
                      : 'hover:underline me-4 md:me-6'
                  }
                >
                  {t(link.key)}
                </a>
              ) : (
                <Link
                  to={link.href}
                  className={
                    index === FOOTER_LINKS.length - 1
                      ? 'hover:underline'
                      : 'hover:underline me-4 md:me-6'
                  }
                >
                  {t(link.key)}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
