import { renderHTML, Card, Header, Navigation } from '../components';
import type { RouteParams } from '../router';

export const AboutPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: 'Home' },
    { href: '/formulaire', text: 'Formulaire' },
    { href: '/about', text: 'About' },
  ];

  const headerProps = {
    title: 'About',
    level: 1,
    className: 'mb-8',
  };

  const cardProps = {
    title: 'ft_transcendence',
    className: 'mb-8 max-w-2xl',
  };

  const html = `
    <div class="flex min-h-screen flex-col">
      <Navigation links='${JSON.stringify(navigationLinks)}' />
      <div class="flex flex-1 flex-col items-center justify-center p-8">
        <Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className}" />
        <Card title="${cardProps.title}" className="${cardProps.className}">
          <p class="text-center text-lg text-gray-700">Pong game made by 42 students !</p>
        </Card>
      </div>
    </div>
  `;

  return renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
  });
};
