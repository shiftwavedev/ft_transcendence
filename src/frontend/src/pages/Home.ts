import { renderHTML, Card, Header, Navigation, Footer } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';
import { apiFetch } from '../utils/auth';

export const HomePage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
    { href: '/play', text: translate('nav.play') },
  ];

  const headerProps = {
    title: translate('pages.home.title'),
    level: 1,
    className: 'mb-8',
  };

  const cardProps = {
    title: translate('pages.home.welcome'),
    className: 'mb-8 max-w-2xl',
  };

  const html = `
    <div class="flex min-h-screen flex-col">
      <Navigation 
        mainLinks='${JSON.stringify(navigationLinks)}' 
      />
      <div class="flex flex-1 flex-col items-center justify-center p-8">
        <Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className}" />
        <Card title="${cardProps.title}" className="${cardProps.className}">
          <p id="api-message" class="text-center text-lg text-gray-700">${translate('pages.home.loading')}</p>
        </Card>
      </div>
      <Footer />
    </div>
  `;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
    Footer: Footer as (props: Record<string, unknown>) => HTMLElement,
  });

  apiFetch('/api/hello', { method: 'GET' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then((data: { message: string }) => {
      const messageElement = container.querySelector('#api-message');
      console.log(data);
      if (messageElement) {
        messageElement.textContent = data.message;
        messageElement.className = 'text-center text-lg text-green-600 font-semibold';
      }
    })
    .catch((err) => {
      const messageElement = container.querySelector('#api-message');
      if (messageElement) {
        messageElement.textContent = translate('common.error', { message: String(err) });
        messageElement.className = 'text-center text-lg text-red-600';
      }
    });

  return container;
};
