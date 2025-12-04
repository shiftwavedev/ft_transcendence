import { renderHTML, Navigation, LanguageSwitcher } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';

export const NotFoundPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/formulaire', text: translate('nav.formulaire') },
    { href: '/about', text: translate('nav.about') },
  ];

  const html = `
    <div class="flex min-h-screen flex-col relative">
      <div class="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>
      <Navigation links='${JSON.stringify(navigationLinks)}' />
      <div class="flex flex-1 flex-col items-center justify-center">
        <h1 class="mb-4 text-9xl font-bold text-gray-300">404</h1>
        <h2 class="mb-8 text-3xl font-semibold text-gray-700">${translate('pages.notFound.title')}</h2>
        <p class="mb-8 text-lg text-gray-600">${translate('pages.notFound.description')}</p>
      </div>
    </div>
  `;

  return renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    LanguageSwitcher: LanguageSwitcher as (props: Record<string, unknown>) => HTMLElement,
  });
};
