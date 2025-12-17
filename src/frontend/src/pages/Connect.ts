import type { LoginInfos, RegisterInfos } from '@ft-transcendence/shared';

import { renderHTML, Card, Header, Navigation, Input, Button } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';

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

function getCookie(name: string): string | undefined {
  const cookies = document.cookie ? document.cookie.split('; ') : [];
  for (const c of cookies) {
    const idx = c.indexOf('=');
    const k = idx >= 0 ? c.slice(0, idx) : c;
    if (k === name) return decodeURIComponent(idx >= 0 ? c.slice(idx + 1) : '');
  }
  return undefined;
}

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
		</div>
	`;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
  });

  const form = container.querySelector('#connect-form') as HTMLFormElement | null;
  const messageElement = container.querySelector('#form-message');

  // Ensure CSRF cookie exists (needed for POST /api/login and /api/register)
  void fetch('http://localhost:8000/api/csrf', { credentials: 'include' }).catch(() => {});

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
        userButton.innerHTML = `
          <div class="font-semibold text-gray-900">${user.firstname} ${user.lastname}</div>
          <div class="text-sm text-gray-600">${user.username}</div>
        `;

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
          userButton.innerHTML = `
            <div class="font-semibold text-gray-900">${user.firstname} ${user.lastname}</div>
            <div class="text-sm text-gray-600">${user.username} • ${user.email}</div>
          `;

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
      const csrfToken = getCookie('csrfToken');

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
            ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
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
        const data: RegisterInfos = {
          firstname: (formData.get('firstname') as string) || '',
          lastname: (formData.get('lastname') as string) || '',
          username: (formData.get('username') as string) || '',
          password: (formData.get('password') as string) || '',
          email: (formData.get('email') as string) || '',
        };

        fetch('http://localhost:8000/api/register', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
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
