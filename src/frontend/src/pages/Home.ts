import type { HelloResponse } from '@ft-transcendence/shared';

import type { RouteParams } from '../router';
import { fetchApi } from '../utils/api';

export const HomePage = (_params: RouteParams): HTMLElement => {
  const div = document.createElement('div');
  div.className = 'flex min-h-screen flex-col items-center justify-center';

  div.innerHTML = `
    <h1 class="mb-8 text-6xl font-bold text-gray-700">ft_transcendence</h1>
    <p class="mb-4 text-lg text-gray-600">Loading...</p>
    <nav class="grid gap-4">
      <a href="/about" data-link class=" justify-self-center rounded px-4 py-2 text-gray-500">About</a>
      <a href="/formulaire" data-link class=" justify-self-center rounded px-4 py-2 text-gray-500">Formulaire</a>
    </nav>
  `;

  fetchApi<HelloResponse>('http://localhost:8000/api/hello')
    .then((data) => {
      const messageElement = div.querySelector('p');
      if (messageElement) {
        messageElement.textContent = data.message;
        messageElement.className = 'mb-4 text-2xl font-semibold text-green-600';
      }
    })
    .catch((err) => {
      const messageElement = div.querySelector('p');
      if (messageElement) {
        messageElement.textContent = err;
        messageElement.className = 'mb-4 text-lg text-red-600';
      }
    });

  return div;
};
