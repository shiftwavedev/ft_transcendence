import type { FormulaireInfos } from '@ft-transcendence/shared';

import {
  renderHTML,
  Card,
  Header,
  Navigation,
  Input,
  Button,
  LanguageSwitcher,
} from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';

export const MiniFormulairePage = (_params: RouteParams): HTMLElement => {
  const navCss = 'rounded px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors';
  const navSheet = 'flex gap-4 mt-4 mx-auto border rounded border-gray-200 bg-white px-6';

  const navigationLinks = [
    { href: '/', text: translate('nav.home'), className: navCss },
    { href: '/formulaire', text: translate('nav.formulaire'), className: navCss },
    { href: '/about', text: translate('nav.about'), className: navCss },
  ];

  const headerProps = {
    title: translate('pages.formulaire.title'),
    level: 1,
    className: 'mb-8',
  };

  const html = `
    <div class="flex min-h-screen flex-col relative">
      <div class="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>
      <Navigation links='${JSON.stringify(navigationLinks)}' className='${navSheet}' />
      <div class="flex flex-1 flex-col items-center justify-center p-8">
        <Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className}" />
        <Card className="w-full max-w-md">
          <form id="mini-form" method="POST" class="space-y-4"></form>
          <div id="form-message" class="mt-4 text-center"></div>
        </Card>
      </div>
    </div>
  `;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
    LanguageSwitcher: LanguageSwitcher as (props: Record<string, unknown>) => HTMLElement,
  });

  const form = container.querySelector('#mini-form') as HTMLFormElement | null;
  const messageElement = container.querySelector('#form-message');

  if (form) {
    const nameInput = Input({
      type: 'text',
      name: 'name',
      id: 'name',
      label: translate('pages.formulaire.nameLabel'),
      required: true,
    });
    const emailInput = Input({
      type: 'email',
      name: 'email',
      id: 'email',
      label: translate('pages.formulaire.emailLabel'),
      required: true,
    });
    const submitButton = Button({
      type: 'submit',
      variant: 'primary',
      className: 'w-full',
      children: translate('pages.formulaire.submit'),
    });

    form.appendChild(nameInput);
    form.appendChild(emailInput);
    form.appendChild(submitButton);

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const formData = new FormData(form);
      const data: FormulaireInfos = {
        name: (formData.get('name') as string) || '',
        email: (formData.get('email') as string) || '',
      };

      fetch('http://localhost:8000/api/miniformulaire', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })
        .then((response) => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.json();
        })
        .then((response: { message: string; data: FormulaireInfos; saveId?: number }) => {
          if (messageElement) {
            messageElement.textContent = translate('pages.formulaire.success', {
              name: response.data?.name || data.name,
            });
            messageElement.className = 'mt-4 text-center text-green-600 font-semibold';
          }
          console.log('Réponse serveur:', response);
        })
        .catch((err) => {
          if (messageElement) {
            messageElement.textContent = translate('pages.formulaire.error', {
              message: String(err),
            });
            messageElement.className = 'mt-4 text-center text-red-600 font-semibold';
          }
          console.error('Erreur:', err);
        });
    });
  }

  return container;
};
