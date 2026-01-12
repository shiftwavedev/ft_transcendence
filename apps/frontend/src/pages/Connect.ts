import type { LoginInfos, RegisterInfos } from '@ft-transcendence/shared-types';

import {
  renderHTML,
  Card,
  Header,
  Navigation,
  Input,
  Button,
  Footer,
  Checkbox,
} from '../components';
import { createElement } from '../components/utils';
import type { RouteParams } from '../router';
import { translate } from '../translate';
import { apiFetch } from '../utils/auth';

// Example users for quick testing
const EXAMPLE_USERS = [
  {
    firstname: 'Alice',
    lastname: 'Smith',
    username: 'alice_smith',
    email: 'alice.smith@example.com',
    password: 'AliceAlice123!',
  },
  {
    firstname: 'Bob',
    lastname: 'Johnson',
    username: 'bob_johnson',
    email: 'bob.johnson@example.com',
    password: 'BobBobBob123!',
  },
  {
    firstname: 'Charlie',
    lastname: 'Brown',
    username: 'charlie_brown',
    email: 'charlie.brown@example.com',
    password: 'Charlie1123!',
  },
  {
    firstname: 'Diana',
    lastname: 'Wilson',
    username: 'diana_wilson',
    email: 'diana.wilson@example.com',
    password: 'Diana1111123!',
  },
  {
    firstname: 'Eve',
    lastname: 'Davis',
    username: 'eve_davis',
    email: 'eve.davis@example.com',
    password: 'EveEveEveEve123!',
  },
];

export const ConnectPage = (params: RouteParams): HTMLElement => {
  const isDev = import.meta.env.DEV;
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
			<Footer />
		</div>
	`;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
    Footer: Footer as (props: Record<string, unknown>) => HTMLElement,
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

    // Add example users dropdown for login
    if (isLogin && isDev) {
      const dropdownContainer = document.createElement('div');
      dropdownContainer.className = 'relative mb-4';

      const dropdownButton = Button({
        type: 'button',
        variant: 'secondary',
        className: 'w-full',
        children: '👤 Load Test User',
      });

      const dropdownMenu = document.createElement('div');
      dropdownMenu.className =
        'absolute z-10 mt-2 w-full rounded-md bg-white shadow-lg border border-gray-200 hidden';
      dropdownMenu.style.maxHeight = '300px';
      dropdownMenu.style.overflowY = 'auto';

      EXAMPLE_USERS.forEach((user) => {
        const userButton = document.createElement('button');
        userButton.type = 'button';
        userButton.className =
          'w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors border-b border-gray-100 last:border-b-0';
        const nameLine = document.createElement('div');
        nameLine.className = 'font-semibold text-gray-900';
        nameLine.textContent = `${user.firstname} ${user.lastname}`;

        const usernameLine = document.createElement('div');
        usernameLine.className = 'text-sm text-gray-600';
        usernameLine.textContent = user.username;

        userButton.replaceChildren(nameLine, usernameLine);

        userButton.addEventListener('click', () => {
          // Fill username and password for login
          const usernameInputEl = form.querySelector('#username') as HTMLInputElement;
          const passwordInputEl = form.querySelector('#password') as HTMLInputElement;

          if (usernameInputEl) usernameInputEl.value = user.username;
          if (passwordInputEl) passwordInputEl.value = user.password;

          // Close dropdown
          dropdownMenu.classList.add('hidden');
        });

        dropdownMenu.appendChild(userButton);
      });

      dropdownButton.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownMenu.classList.toggle('hidden');
      });

      // Close dropdown when clicking outside
      document.addEventListener('click', (e) => {
        if (!dropdownContainer.contains(e.target as Node)) {
          dropdownMenu.classList.add('hidden');
        }
      });

      dropdownContainer.appendChild(dropdownButton);
      dropdownContainer.appendChild(dropdownMenu);
      form.appendChild(dropdownContainer);
    }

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

      // Add example users dropdown for testing (dev only)
      if (isDev) {
        const dropdownContainer = document.createElement('div');
        dropdownContainer.className = 'relative mb-4';

        const dropdownButton = Button({
          type: 'button',
          variant: 'secondary',
          className: 'w-full',
          children: '👤 Load Test User',
        });

        const dropdownMenu = document.createElement('div');
        dropdownMenu.className =
          'absolute z-10 mt-2 w-full rounded-md bg-white shadow-lg border border-gray-200 hidden';
        dropdownMenu.style.maxHeight = '300px';
        dropdownMenu.style.overflowY = 'auto';

        EXAMPLE_USERS.forEach((user) => {
          const userButton = document.createElement('button');
          userButton.type = 'button';
          userButton.className =
            'w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors border-b border-gray-100 last:border-b-0';
          const nameLine = document.createElement('div');
          nameLine.className = 'font-semibold text-gray-900';
          nameLine.textContent = `${user.firstname} ${user.lastname}`;

          const usernameLine = document.createElement('div');
          usernameLine.className = 'text-sm text-gray-600';
          usernameLine.textContent = `${user.username} • ${user.email}`;

          userButton.replaceChildren(nameLine, usernameLine);

          userButton.addEventListener('click', () => {
            // Fill all inputs with selected user data
            const firstnameInputEl = form.querySelector('#firstname') as HTMLInputElement;
            const lastnameInputEl = form.querySelector('#lastname') as HTMLInputElement;
            const usernameInputEl = form.querySelector('#username') as HTMLInputElement;
            const emailInputEl = form.querySelector('#email') as HTMLInputElement;
            const passwordInputEl = form.querySelector('#password') as HTMLInputElement;

            if (firstnameInputEl) firstnameInputEl.value = user.firstname;
            if (lastnameInputEl) lastnameInputEl.value = user.lastname;
            if (usernameInputEl) usernameInputEl.value = user.username;
            if (emailInputEl) emailInputEl.value = user.email;
            if (passwordInputEl) passwordInputEl.value = user.password;

            // Close dropdown
            dropdownMenu.classList.add('hidden');
          });

          dropdownMenu.appendChild(userButton);
        });

        dropdownButton.addEventListener('click', (e) => {
          e.stopPropagation();
          dropdownMenu.classList.toggle('hidden');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
          if (!dropdownContainer.contains(e.target as Node)) {
            dropdownMenu.classList.add('hidden');
          }
        });

        dropdownContainer.appendChild(dropdownButton);
        dropdownContainer.appendChild(dropdownMenu);
        form.insertBefore(dropdownContainer, usernameInput);
      }
    }

    if (isRegister) {
      const privacyLinkText = translate('footer.privacyPolicy') || 'privacy policy';
      const consentLabelText =
        translate('pages.register.consentLabel') || 'I accept the {privacyLink}';
      const privacyLink = createElement('a', {
        href: '/privacy',
        className: 'text-blue-600 hover:text-blue-700 underline',
        'data-link': true,
      });
      privacyLink.textContent = privacyLinkText;

      const labelContainer = createElement('span');
      const labelParts = consentLabelText.split('{privacyLink}');
      if (labelParts.length === 2) {
        if (labelParts[0]) {
          labelContainer.appendChild(document.createTextNode(labelParts[0]));
        }
        labelContainer.appendChild(privacyLink);
        if (labelParts[1]) {
          labelContainer.appendChild(document.createTextNode(labelParts[1]));
        }
      } else {
        labelContainer.textContent = consentLabelText;
      }

      const consentCheckboxElement = Checkbox({
        id: 'consent-privacy-policy',
        name: 'consentPrivacyPolicy',
        required: true,
        labelHtml: labelContainer.innerHTML,
      });
      form.appendChild(consentCheckboxElement);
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

        apiFetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
              window.history.pushState({}, '', '/profil');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }, 1000);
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
        const consentValue = formData.get('consentPrivacyPolicy');
        const consentChecked = consentValue === 'on' || consentValue === 'true';

        if (!consentChecked) {
          if (messageElement) {
            messageElement.textContent = translate('pages.register.consentRequired');
            messageElement.className = 'mt-4 text-center text-red-600 font-semibold';
          }
          return;
        }

        const data: RegisterInfos = {
          firstname: (formData.get('firstname') as string) || '',
          lastname: (formData.get('lastname') as string) || '',
          username: (formData.get('username') as string) || '',
          password: (formData.get('password') as string) || '',
          email: (formData.get('email') as string) || '',
          consentPrivacyPolicy: true,
        };

        apiFetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
