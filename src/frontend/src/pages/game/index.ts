import { renderHTML, Card, Header, Navigation, Button, Footer } from '../../components/index.js';
import type { RouteParams } from '../../router.js';
import { translate } from '../../translate/index.js';

export const PlayPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
    { href: '/play', text: translate('nav.play') },
  ];

  const headerProps = {
    title: translate('pages.play.title'),
    level: 1,
    className: 'mb-2 sm:mb-4',
  };

  const html = `
    <div class="flex min-h-screen flex-col">
      <Navigation mainLinks='${JSON.stringify(navigationLinks)}' />
      <div class="flex flex-1 flex-col items-center p-4 sm:p-8 w-full overflow-x-hidden">
        <Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className} mb-8" />
        <canvas id="myCanvas" width="400" height="300" style="border:1px solid #000000;"></canvas>
      </div>
    </div>
	`;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
    Button: Button as (props: Record<string, unknown>) => HTMLElement,
    Footer: Footer as (props: Record<string, unknown>) => HTMLElement,
  });

  return container;
};
