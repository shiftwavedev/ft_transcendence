import type { LoginInfos, RegisterInfos } from '@ft-transcendence/shared';

import { renderHTML, Card, Header, Navigation, Input, Button } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';

export const ConnectPage = (params: RouteParams): HTMLElement => {
  const typeForm = params.typeForm === '1' ? 1 : 0;
  const isLogin = typeForm === 0;
  const isRegister = typeForm === 1;

  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
  ];

  const headerProps = {
    title: isLogin ? translate('pages.login.title') : translate('pages.register.title'),
    level: 1,
    className: 'mb-8',
  };

  const html = `
		<div class="flex min-h-screen flex-col">
			<Navigation mainLinks='${JSON.stringify(navigationLinks)}' />
			<div class="flex flex-1 flex-col items-center justify-center p-8">
				<Header title="${headerProps.title}" level="${headerProps.level}" className="${headerProps.className}" />
				<Card className="w-full max-w-md">
					<form id="connect-form" method="POST" class="space-y-4"></form>
					<div id="form-message" class="mt-4 text-center"></div>
				</Card>
			</div>
		</div>
	`;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
  });

  const form = container.querySelector('#connect-form') as HTMLFormElement | null;
  const messageElement = container.querySelector('#form-message');

  if (form) {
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

    form.appendChild(usernameInput);
    form.appendChild(passwordInput);

    if (isRegister) {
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
      const emailInput = Input({
        type: 'email',
        name: 'email',
        id: 'email',
        label: translate('pages.register.emailLabel'),
        required: true,
      });

      form.insertBefore(firstnameInput, usernameInput);
      form.insertBefore(lastnameInput, usernameInput);
      form.insertBefore(emailInput, usernameInput);
    }

    const submitButton = Button({
      type: 'submit',
      variant: 'primary',
      className: 'w-full',
      children: isLogin ? translate('pages.login.submit') : translate('pages.register.submit'),
    });

    form.appendChild(submitButton);

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const formData = new FormData(form);

      if (isLogin) {
        const data: LoginInfos = {
          username: (formData.get('username') as string) || '',
          password: (formData.get('password') as string) || '',
        };

        fetch('http://localhost:8000/api/login', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        })
          .then((response) => {
            console.log('Response status:', response.status);
            if (!response.ok) {
              return response.json().then((errorData) => {
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
              });
            }
            return response.json();
          })
          .then((response: { statusCode: number; message: string; data: { username: string } }) => {
            if (messageElement) {
              messageElement.textContent = translate('pages.login.success', {
                username: response.data?.username || data.username,
              });
              messageElement.className = 'mt-4 text-center text-green-600 font-semibold';
            }
            console.log('Réponse serveur:', response);

            setTimeout(() => {
              window.history.pushState({}, '', '/');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }, 3000);
          })
          .catch((err) => {
            if (messageElement) {
              messageElement.textContent = translate('pages.login.error', {
                message: err.message || String(err),
              });
              messageElement.className = 'mt-4 text-center text-red-600 font-semibold';
            }
            console.error('Erreur:', err);
          });
      } else {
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
            console.log('Response status:', response.status);
            if (!response.ok) {
              return response.json().then((errorData) => {
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
              });
            }
            return response.json();
          })
          .then(
            (response: {
              statusCode: number;
              message: string;
              data: { username: string; firstname: string; lastname: string; email: string };
              saveId?: number;
            }) => {
              if (messageElement) {
                messageElement.textContent = translate('pages.register.success', {
                  username: response.data?.username || data.username,
                });
                messageElement.className = 'mt-4 text-center text-green-600 font-semibold';
              }
              console.log('Réponse serveur:', response);

              setTimeout(() => {
                window.history.pushState({}, '', '/connect?typeForm=0');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }, 3000);
            }
          )
          .catch((err) => {
            if (messageElement) {
              messageElement.textContent = translate('pages.register.error', {
                message: err.message || String(err),
              });
              messageElement.className = 'mt-4 text-center text-red-600 font-semibold';
            }
            console.error('Erreur:', err);
          });
      }
    });
  }

  return container;
};
