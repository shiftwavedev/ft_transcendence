import type { ProfilInfos } from '@ft-transcendence/shared';

import { renderHTML, Card, Header, Navigation, Input } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';

export const ProfilPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
  ];

  const url = 'http://localhost:8000/api/profile';
  let myProfil = {} as ProfilInfos;

  const headerProps = {
    title: translate('profil.title'),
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

        </Card>
      </div>
    </div>
  `;

  const checkAuthToken = async () => {
    try {
      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include', // Envoie le cookie authToken
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      // Si l'authentification échoue (401/403)
      if (response.status === 401 || response.status === 403) {
        console.error('Authentication failed - no valid token');
        setTimeout(() => {
          window.history.pushState({}, '', '/connect?typeForm=0');
          window.dispatchEvent(new PopStateEvent('popstate'));
        }, 1000);
        return;
      }

      // Si autre erreur HTTP
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Parser le JSON - C'EST ICI QU'ÉTAIT LE PROBLÈME
      const data = await response.json();
      console.log('✅ Profile data:', data);
      console.log('User info:', data.data);
      console.log('Full profile:', data.profil);

      myProfil = data.profil;

      const form = container.querySelector('#connect-form') as HTMLFormElement | null;

      if (form) {
        const firstnameInfos = Input({
          type: 'text',
          name: 'firstname',
          id: 'firstname',
          label: translate('profil.firstnameLabel'),
          required: true,
          placeholder: myProfil.firstname,
          className: 'bg-gray-500/50',
          readonly: 'readonly',
        });

        const lastnameInfos = Input({
          type: 'text',
          name: 'lastname',
          id: 'lastname',
          label: translate('profil.lastnameLabel'),
          required: true,
          placeholder: myProfil.lastname,
          className: 'bg-gray-500/50',
          readonly: 'readonly',
        });

        const usernameInfos = Input({
          type: 'text',
          name: 'username',
          id: 'username',
          label: translate('profil.usernameLabel'),
          required: true,
          placeholder: myProfil.username,
          className: 'bg-gray-500/50',
          readonly: 'readonly',
        });

        const emailInfos = Input({
          type: 'text',
          name: 'email',
          id: 'email',
          label: translate('profil.emailLabel'),
          required: true,
          placeholder: myProfil.email,
          className: 'bg-gray-500/50',
        });

        form.appendChild(firstnameInfos);
        form.appendChild(lastnameInfos);
        form.appendChild(usernameInfos);
        form.appendChild(emailInfos);
      }

      // TODO: Afficher les données dans l'UI ici
      return data;
    } catch (err) {
      console.error('Fetch error:', err);
      setTimeout(() => {
        window.history.pushState({}, '', '/404');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, 1000);
    }
  };

  checkAuthToken();

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
  });

  return container;
};
