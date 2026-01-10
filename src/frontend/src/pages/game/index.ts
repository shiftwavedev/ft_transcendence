// import { renderHTML, Card, Header, Navigation, Button, Footer } from '../../components/index.js';
// import type { RouteParams } from '../../router.js';
// import { translate } from '../../translate/index.js';

// export const PlayPage = (_params: RouteParams): HTMLElement => {
//   const navigationLinks = [
//     { href: '/', text: translate('nav.home') },
//     { href: '/about', text: translate('nav.about') },
//     { href: '/play', text: translate('nav.play') },
//   ];

//   const headerProps = {
//     title: translate('pages.play.title'),
//     level: 1,
//     className: 'mb-2 sm:mb-4',
//   };

//   const html = `
//     <div class="flex min-h-screen flex-col">
//       <Navigation mainLinks='${JSON.stringify(navigationLinks)}' />
//       <div class="flex flex-1 flex-col items-center p-4 sm:p-8 w-full overflow-x-hidden">
//         <Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className} mb-8" />
//       </div>
//     </div>
// 	`;

//   const container = renderHTML(html, {
//     Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
//     Header: Header as (props: Record<string, unknown>) => HTMLElement,
//     Card: Card as (props: Record<string, unknown>) => HTMLElement,
//     Button: Button as (props: Record<string, unknown>) => HTMLElement,
//     Footer: Footer as (props: Record<string, unknown>) => HTMLElement,
//   });

//   return container;
// };

import { renderHTML, Navigation, Header, Footer } from '../../components';
import type { RouteParams } from '../../router';
import { translate } from '../../translate';

import { GameCanvas } from './canvas/GameCanvas';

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
      <div class="flex flex-1 flex-col items-center justify-center p-8">
        <Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className}" />
        <h1 class="text-4xl font-bold mb-8">${translate('pages.play.title')}</h1>
        
        <!-- Game mode selector -->
        <div id="mode-selector" class="mb-4 flex gap-4">
          <button id="mode-local" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Local (2 players)</button>
          <button id="mode-remote" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Remote (2 players)</button>
          <button id="mode-multiplayer" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Multiplayer</button>
        </div>

        <!-- Game container -->
        <div id="game-container" class="w-full max-w-4xl aspect-video bg-black rounded-lg shadow-lg overflow-hidden"></div>
        
        <!-- Controls info -->
        <div class="mt-4 text-center text-gray-600">
          <p>Player 1: <kbd class="px-2 py-1 bg-gray-200 rounded">W</kbd> / <kbd class="px-2 py-1 bg-gray-200 rounded">S</kbd></p>
          <p>Player 2: <kbd class="px-2 py-1 bg-gray-200 rounded">↑</kbd> / <kbd class="px-2 py-1 bg-gray-200 rounded">↓</kbd></p>
        </div>
      </div>
      <Footer />
    </div>
  `;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Footer: Footer as (props: Record<string, unknown>) => HTMLElement,
  });

  const gameContainer = container.querySelector('#game-container') as HTMLElement;
  let gameCanvas: GameCanvas | null = null;

  // Mode selection handlers
  const startGame = (mode: 'local' | 'remote' | 'multiplayer') => {
    if (gameCanvas) {
      gameCanvas.destroy();
    }
    gameCanvas = new GameCanvas(gameContainer, mode);
    gameCanvas.start();
  };

  container.querySelector('#mode-local')?.addEventListener('click', () => startGame('local'));
  container.querySelector('#mode-remote')?.addEventListener('click', () => startGame('remote'));
  container
    .querySelector('#mode-multiplayer')
    ?.addEventListener('click', () => startGame('multiplayer'));

  // Start default mode (local)
  startGame('local');

  return container;
};
