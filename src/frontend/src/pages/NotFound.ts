import { renderHTML, Navigation } from '../components';
import type { RouteParams } from '../router';

export const NotFoundPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: 'Home' },
    { href: '/formulaire', text: 'Formulaire' },
    { href: '/about', text: 'About' },
  ];

  const html = `
    <div class="flex min-h-screen flex-col">
      <Navigation links='${JSON.stringify(navigationLinks)}' />
      <div class="flex flex-1 flex-col items-center justify-center">
        <h1 class="mb-4 text-9xl font-bold text-gray-300">404</h1>
        <h2 class="mb-8 text-3xl font-semibold text-gray-700">Page Not Found</h2>
        <p class="mb-8 text-lg text-gray-600">The page you are looking for does not exist.</p>
      </div>
    </div>
  `;

  return renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
  });
};
