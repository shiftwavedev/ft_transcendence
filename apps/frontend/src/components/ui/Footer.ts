import { translate } from '../../translate';
import { createElement, type ComponentProps } from '../utils';

export interface FooterProps extends ComponentProps {
  className?: string;
}

export function Footer({ className = '', ...props }: FooterProps): HTMLElement {
  const footer = createElement('footer', {
    className: `bg-gray-50 rounded-lg shadow-sm border border-gray-200 m-4 ${className}`.trim(),
    ...props,
  });

  const container = createElement('div', {
    className: 'w-full mx-auto max-w-screen-xl p-4 md:flex md:items-center md:justify-between',
  });

  const copyright = createElement('span', {
    className: 'text-sm text-gray-600 sm:text-center',
  });
  const currentYear = new Date().getFullYear();
  const copyrightText = document.createTextNode(`© ${currentYear} `);
  const link = createElement('a', {
    href: '/',
    className: 'hover:underline font-semibold',
    'data-link': true,
  });
  link.textContent = 'ft_transcendence™';
  const rightsText = document.createTextNode('. All Rights Reserved.');
  copyright.appendChild(copyrightText);
  copyright.appendChild(link);
  copyright.appendChild(rightsText);

  const linksList = createElement('ul', {
    className: 'flex flex-wrap items-center mt-3 text-sm font-medium text-gray-600 sm:mt-0',
  });

  const links = [
    { href: '/about', text: translate('footer.about') },
    { href: '/privacy', text: translate('footer.privacyPolicy') },
    {
      href: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
      text: translate('footer.licensing'),
      external: true,
    },
  ];

  links.forEach((linkData, index) => {
    const listItem = createElement('li');
    const isLast = index === links.length - 1;
    const linkElement = createElement('a', {
      href: linkData.href,
      className: isLast ? 'hover:underline' : 'hover:underline me-4 md:me-6',
      ...(linkData.external
        ? { target: '_blank', rel: 'noopener noreferrer' }
        : { 'data-link': true }),
    });
    linkElement.textContent = linkData.text;
    listItem.appendChild(linkElement);
    linksList.appendChild(listItem);
  });

  container.appendChild(copyright);
  container.appendChild(linksList);
  footer.appendChild(container);

  return footer;
}
