import { Link } from 'react-router-dom';

interface FooterLink {
  href: string;
  text: string;
  external?: boolean;
}

const FOOTER_LINKS: FooterLink[] = [
  { href: '/about', text: 'About' },
  { href: '/privacy', text: 'Privacy Policy' },
  { href: 'https://www.gnu.org/licenses/agpl-3.0.en.html', text: 'Licensing', external: true },
];

/**
 * Application footer with copyright and navigation links
 */
export function Footer({ className = '' }: { className?: string }) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className={`bg-gray-50 rounded-lg shadow-sm border border-gray-200 m-4 ${className}`.trim()}
    >
      <div className="w-full mx-auto max-w-screen-xl p-4 md:flex md:items-center md:justify-between">
        <span className="text-sm text-gray-600 sm:text-center">
          © {currentYear}{' '}
          <Link to="/" className="hover:underline font-semibold">
            ft_transcendence™
          </Link>
          . All Rights Reserved.
        </span>

        <ul className="flex flex-wrap items-center mt-3 text-sm font-medium text-gray-600 sm:mt-0">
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
                  {link.text}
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
                  {link.text}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
