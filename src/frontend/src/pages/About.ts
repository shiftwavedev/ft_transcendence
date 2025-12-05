import { renderHTML, Card, Header, Navigation, LanguageSwitcher } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';

export const AboutPage = (_params: RouteParams): HTMLElement => {
  const navCss = 'rounded px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors';
  const navSheet = 'flex gap-4 mt-4 mx-auto border rounded border-gray-200 bg-white px-6';

  const navigationLinks = [
    { href: '/', text: translate('nav.home'), className: navCss },
    { href: '/formulaire', text: translate('nav.formulaire'), className: navCss },
    { href: '/about', text: translate('nav.about'), className: navCss },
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
    <div class="flex min-h-screen flex-col relative">
      <div class="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>
      <Navigation links='${JSON.stringify(navigationLinks)}'  className='${navSheet}'/>
      <div class="flex flex-1 flex-col items-center justify-center p-8">
        <Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className}" />
        <Card title="${cardProps.title}" className="${cardProps.className}">
          <p class="text-center text-lg text-gray-700">${translate('pages.about.description')}</p>
        </Card>
      </div>
    </div>
  `;

  return renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
    LanguageSwitcher: LanguageSwitcher as (props: Record<string, unknown>) => HTMLElement,
  });
};
