import { createElement, type ComponentProps } from '../utils';

import { LanguageSwitcher } from './LanguageSwitcher';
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

const NAVBAR_BASE_CSS = 'flex items-center px-6 py-4 border-b border-gray-200 bg-white';
const LEFT_SECTION_CSS = 'flex-1';
const CENTER_SECTION_CSS = 'flex-1 flex justify-center';
const RIGHT_SECTION_CSS = 'flex-1 flex justify-end items-center gap-4';
const MAIN_NAV_CSS = 'flex gap-4';
const MAIN_NAV_LINK_CSS = 'rounded px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors';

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

  // Left section (empty, used for layout balance)
  const leftSection = createElement('div', {
    className: LEFT_SECTION_CSS,
  });
  navbar.appendChild(leftSection);

  // Center section :: Main navigation
  const centerSection = createElement('div', {
    className: CENTER_SECTION_CSS,
  });
  const mainNav = createNavLinks(mainLinks);
  centerSection.appendChild(mainNav);
  navbar.appendChild(centerSection);

  // Right section :: Auth links and language switcher
  const rightSection = createElement('div', {
    className: RIGHT_SECTION_CSS,
  });

  const setConnect = SetConnect({});
  rightSection.appendChild(setConnect);

  const languageSwitcher = LanguageSwitcher({});
  rightSection.appendChild(languageSwitcher);

  navbar.appendChild(rightSection);

  return navbar;
}
