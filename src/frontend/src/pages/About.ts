import type { RouteParams } from '../router';

export const AboutPage = (_params: RouteParams): HTMLElement => {
  const div = document.createElement('div');
  div.className = 'flex min-h-screen flex-col items-center justify-center';

  div.innerHTML = `
    <h1 class="mb-4 text-5xl font-bold">About</h1>
    <p class="mb-8 max-w-2xl text-center text-lg text-gray-700">
    <code>ft_transcendence</code> is a pong game made by 42 students !
    </p>
    <a href="/" data-link class="rounded px-6 py-3 text-gray-500">
      Back to Home
    </a>
  `;

  return div;
};
