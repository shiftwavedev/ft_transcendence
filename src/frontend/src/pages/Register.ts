import type { RegisterInfos } from '@ft-transcendence/shared';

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

export const RegisterPage = (_params: RouteParams): HTMLElement => {
  const navCss = 'rounded px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors';
  const navSheet = 'flex gap-4 mt-4 mx-auto border rounded border-gray-200 bg-white px-6';

  const navigationLinks = [
    { href: '/', text: translate('nav.home'), className: navCss },
    { href: '/formulaire', text: translate('nav.formulaire'), className: navCss },
    { href: '/about', text: translate('nav.about'), className: navCss },
  ];

  const headerProps = {
    title: translate('pages.register.title'),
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
					<form id="register-form" method="POST" class="space-y-4"></form>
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

  const form = container.querySelector('#register-form') as HTMLFormElement | null;
  const messageElement = container.querySelector('#form-message');

  if (form) {
    const firstnameInput = Input({
      type: 'text',
      name: 'firstname',
      id: 'firstname',
      label: translate('pages.register.firstnameLabel'),
      required: true,
    });
    const lastnameInput = Input({
      type: 'text',
      name: 'lastname',
      id: 'lastname',
      label: translate('pages.register.lastnameLabel'),
      required: true,
    });
    const usernameInput = Input({
      type: 'text',
      name: 'username',
      id: 'username',
      label: translate('pages.register.usernameLabel'),
      required: true,
    });
    const passwordInput = Input({
      type: 'password',
      name: 'password',
      id: 'password',
      label: translate('pages.register.passwordLabel'),
      required: true,
    });
    const emailInput = Input({
      type: 'email',
      name: 'email',
      id: 'email',
      label: translate('pages.register.emailLabel'),
      required: true,
    });
    const submitButton = Button({
      type: 'submit',
      variant: 'primary',
      className: 'w-full',
      children: translate('pages.register.submit'),
    });

    form.appendChild(firstnameInput);
    form.appendChild(lastnameInput);
    form.appendChild(usernameInput);
    form.appendChild(passwordInput);
    form.appendChild(emailInput);
    form.appendChild(submitButton);

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const formData = new FormData(form);
      const data: RegisterInfos = {
        firstname: (formData.get('firstname') as string) || '',
        lastname: (formData.get('lastname') as string) || '',
        username: (formData.get('username') as string) || '',
        password: (formData.get('password') as string) || '',
        email: (formData.get('email') as string) || '',
      };

      fetch('http://localhost:8000/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })
        .then((response) => {
          console.log(response);
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.json();
        })
        .then((response: { message: string; data: RegisterInfos; saveId?: number }) => {
          if (messageElement) {
            messageElement.textContent = translate('pages.register.success', {
              username: response.data?.username || data.username,
            });
            messageElement.className = 'mt-4 text-center text-green-600 font-semibold';
          }
          console.log('Réponse serveur:', response);
        })
        .catch((err) => {
          if (messageElement) {
            messageElement.textContent = translate('pages.register.error', {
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
