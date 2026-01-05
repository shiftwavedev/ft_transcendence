import { createElement, type ComponentProps } from '../utils';

import { LanguageSwitcher } from './LanguageSwitcher';
import { createMobileMenuDropdown } from './NavigationMobileMenu';
import { SetConnect } from './SetConnect';

export interface NavLink {
  href: string;
  text: string;
  className?: string;
}

export interface NavigationProps extends ComponentProps {
  mainLinks: NavLink[];
  className?: string;
}

const NAVBAR_BASE_CSS =
  'flex items-center px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 bg-white relative';
const LOGO_CSS =
  'flex items-center text-xl font-bold text-blue-600 hover:text-blue-700 transition-colors';
const LEFT_SECTION_CSS = 'flex-1';
const CENTER_SECTION_CSS = 'hidden lg:flex flex-1 justify-center';
const RIGHT_SECTION_CSS = 'flex-1 flex justify-end items-center gap-2 sm:gap-4';
const MAIN_NAV_CSS = 'flex gap-4';
const MAIN_NAV_LINK_CSS =
  'rounded px-3 sm:px-4 py-2 text-sm sm:text-base text-gray-500 hover:text-gray-700 transition-colors whitespace-nowrap';

function createNavLinks(links: NavLink[], className?: string): HTMLElement {
  const nav = createElement('nav', {
    className: className ? `${MAIN_NAV_CSS} ${className}`.trim() : MAIN_NAV_CSS,
  });

  links.forEach((link) => {
    const linkElement = createElement(
      'a',
      {
        href: link.href,
        className: link.className
          ? `${MAIN_NAV_LINK_CSS} ${link.className}`.trim()
          : MAIN_NAV_LINK_CSS,
        'data-link': true,
      },
      link.text
    );
    nav.appendChild(linkElement);
  });

  return nav;
}

export function Navigation({ mainLinks, className = '', ...props }: NavigationProps): HTMLElement {
  const navbar = createElement('nav', {
    ...props,
    className: [NAVBAR_BASE_CSS, className].filter(Boolean).join(' ').trim(),
  });

  // Left section :: Logo
  const leftSection = createElement('div', {
    className: LEFT_SECTION_CSS,
  });
  const logoLink = createElement(
    'a',
    {
      href: '/',
      className: LOGO_CSS,
      'data-link': true,
    },
    '🏓'
  );
  leftSection.appendChild(logoLink);
  navbar.appendChild(leftSection);

  // Center section :: Main navigation (desktop only)
  const centerSection = createElement('div', {
    className: CENTER_SECTION_CSS,
  });
  const mainNav = createNavLinks(mainLinks);
  centerSection.appendChild(mainNav);
  navbar.appendChild(centerSection);

  // Right section :: Desktop: Auth links and language switcher | Mobile: Dropdown button
  const rightSection = createElement('div', {
    className: RIGHT_SECTION_CSS,
  });

  // Desktop: Show auth and language switcher directly
  const desktopAuth = createElement('div', {
    className: 'hidden lg:flex items-center gap-4',
  });
  const setConnect = SetConnect({});
  desktopAuth.appendChild(setConnect);
  const languageSwitcher = LanguageSwitcher({});
  desktopAuth.appendChild(languageSwitcher);
  rightSection.appendChild(desktopAuth);

  // Mobile: Create menu button and dropdown
  const mobileMenu = createMobileMenuDropdown(mainLinks);
  rightSection.appendChild(mobileMenu.button);
  navbar.appendChild(rightSection);
  navbar.appendChild(mobileMenu.dropdown);

  return navbar;
}
