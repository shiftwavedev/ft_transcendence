import { createElement, type ComponentProps } from '../utils';

export interface NavLink {
  href: string;
  text: string;
}

export interface NavigationProps extends ComponentProps {
  links: NavLink[];
  className?: string;
}

export function Navigation({ links, className = '', ...props }: NavigationProps): HTMLElement {
  const nav = createElement('nav', {
    className:
      `flex gap-4 mt-4 mx-auto border rounded border-gray-200 bg-white px-6 ${className}`.trim(),
    ...props,
  });

  links.forEach((link) => {
    const linkElement = createElement(
      'a',
      {
        href: link.href,
        className: 'rounded px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors',
        'data-link': true,
      },
      link.text
    );
    nav.appendChild(linkElement);
  });

  return nav;
}
