import type { RouteParams } from '../router';

export const NotFoundPage = (_params: RouteParams): HTMLElement => {
  const div = document.createElement('div');
  div.className = 'flex min-h-screen flex-col items-center justify-center';

  div.innerHTML = `
    <h1 class="mb-4 text-9xl font-bold text-gray-300">404</h1>
    <h2 class="mb-8 text-3xl font-semibold text-gray-700">Page Not Found</h2>
    <p class="mb-8 text-lg text-gray-600">The page you are looking for does not exist.</p>
    <a href="/" data-link class="rounded px-6 py-3 text-gray-500">
      Back to Home
    </a>
  `;

  return div;
};
