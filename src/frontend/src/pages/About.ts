import { renderHTML, Card, Header, Navigation, Footer } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';

export const AboutPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
    { href: '/play', text: translate('nav.play') },
  ];

  const headerProps = {
    title: translate('pages.about.title'),
    level: 1,
    className: 'mb-8',
  };

  const cardProps = {
    title: translate('pages.home.title'),
    className: 'mb-8 max-w-2xl',
  };

  const html = `
    <div class="flex min-h-screen flex-col">
      <Navigation mainLinks='${JSON.stringify(navigationLinks)}' />
      <div class="flex flex-1 flex-col items-center justify-center p-8">
        <Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className}" />
        <Card title="${cardProps.title}" className="${cardProps.className}">
          <p class="text-center text-lg text-gray-700">${translate('pages.about.description')}</p>
        </Card>
      </div>
      <Footer />
    </div>
  `;

  return renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
    Footer: Footer as (props: Record<string, unknown>) => HTMLElement,
  });
};
