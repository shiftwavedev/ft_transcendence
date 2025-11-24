import type { FormulaireInfos } from '@ft-transcendence/shared';

import type { RouteParams } from '../router';
import { fetchApi } from '../utils/api';

export const MiniFormulairePage = (_params: RouteParams): HTMLElement => {
  const div = document.createElement('div');
  div.className = 'flex min-h-screen flex-col items-center justify-center';

  div.innerHTML = `
		<form method="POST" class="rounded-sm border-2 border-gray-600 ">
			<div class="rounded-sm bg-gray-80 mb-4 text-lg text-gray-600">
				<label for="name">Enter your name: </label>
				<input type="text" name="name" id="bg-white name" required />
			</div>
			<div class="rounded-sm bg-gray-80 mb-4 text-lg text-gray-600">
				<label for="email">Enter your email: </label>
				<input type="email" name="email" id="bg-white email" required />
			</div>
			<div class="rounded-sm bg-gray-80 mb-4 text-lg text-gray-600">
				<input type="submit"name="Subscribe!" />
			</div>
		</form>
	`;

  const form = div.querySelector('form') as HTMLFormElement | null;
  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault(); // Empêcher le rechargement de la page
      // Récupérer les données du formulaire
      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());
      console.log(data);
      fetchApi<FormulaireInfos>('http://localhost:8000/api/miniformulaire', 'POST', data)
        .then((response) => console.log('Réponse serveur:', response))
        .catch((err) => console.error('Erreur:', err));
    });
  }

  return div;
};
