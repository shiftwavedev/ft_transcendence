import { createElement, type ComponentProps } from '../utils';

export interface NavLink {
  href: string;
  text: string;
  className?: string;
}

export interface NavigationProps extends ComponentProps {
  links: NavLink[];
  className?: string;
}

export function Navigation({ links, classNameProps, ...props }: NavigationProps): HTMLElement {
  const nav = createElement('nav', {
    className: classNameProps,
    ...props,
  });

  links.forEach((link) => {
    const linkElement = createElement(
      'a',
      {
        href: link.href,
        className: link.className,
        'data-link': true,
      },
      link.text
    );
    nav.appendChild(linkElement);
  });

  return nav;
}

// `"flex gap-4 mt-4 mx-auto border rounded border-gray-200 bg-white px-6" ${className}`.trim(),
