import type { ProfilInfos } from '@ft-transcendence/shared';

import { renderHTML, Card, Header, Navigation, Input, Button } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';
import { apiFetch, apiRefresh } from '../utils/auth';

export const ProfilPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
  ];

  const url = 'http://localhost:8000/api/profile';
  let myProfil = {} as ProfilInfos;

  const headerProps = {
    title: translate('pages.profil.title'),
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

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
  });

  const checkAuthToken = async () => {
    try {
      const response = await apiFetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      // If auth fails, try refresh once then retry profile
      if (response.status === 401 || response.status === 403) {
        const refreshed = await apiRefresh().catch(() => false);
        if (refreshed) {
          const retry = await apiFetch(url, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
          });
          if (retry.ok) {
            const data = await retry.json();
            myProfil = data.profil;
            const form = container.querySelector('#connect-form') as HTMLFormElement | null;
            if (form) {
              const firstnameInfos = Input({
                type: 'text',
                name: 'firstname',
                id: 'firstname',
                label: translate('pages.profil.firstnameLabel'),
                required: true,
                value: myProfil.firstname,
                placeholder: myProfil.firstname,
                className: 'bg-gray-500/50',
                disabled: 'disabled',
              });

              const lastnameInfos = Input({
                type: 'text',
                name: 'lastname',
                id: 'lastname',
                label: translate('pages.profil.lastnameLabel'),
                required: true,
                value: myProfil.lastname,
                placeholder: myProfil.lastname,
                className: 'bg-gray-500/50',
                disabled: 'disabled',
              });

              const usernameInfos = Input({
                type: 'text',
                name: 'username',
                id: 'username',
                label: translate('pages.profil.usernameLabel'),
                required: true,
                value: myProfil.username,
                placeholder: myProfil.username,
                className: 'bg-gray-500/50',
                disabled: 'disabled',
              });

              const emailInfos = Input({
                type: 'text',
                name: 'email',
                id: 'email',
                label: translate('pages.profil.emailLabel'),
                required: true,
                placeholder: myProfil.email,
                className: 'bg-gray-500/50',
              });

              const submitButton = Button({
                type: 'submit',
                variant: 'primary',
                className: 'w-full',
                children: translate('pages.profil.submit'),
              });

              form.appendChild(firstnameInfos);
              form.appendChild(lastnameInfos);
              form.appendChild(usernameInfos);
              form.appendChild(emailInfos);
              form.appendChild(submitButton);
            }
            return data;
          }
        }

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
          label: translate('pages.profil.firstnameLabel'),
          required: true,
          value: myProfil.firstname,
          placeholder: myProfil.firstname,
          className: 'bg-gray-500/50',
          disabled: 'disabled',
        });

        const lastnameInfos = Input({
          type: 'text',
          name: 'lastname',
          id: 'lastname',
          label: translate('pages.profil.lastnameLabel'),
          required: true,
          value: myProfil.lastname,
          placeholder: myProfil.lastname,
          className: 'bg-gray-500/50',
          disabled: 'disabled',
        });

        const usernameInfos = Input({
          type: 'text',
          name: 'username',
          id: 'username',
          label: translate('pages.profil.usernameLabel'),
          required: true,
          value: myProfil.username,
          placeholder: myProfil.username,
          className: 'bg-gray-500/50',
          disabled: 'disabled',
        });

        const emailInfos = Input({
          type: 'text',
          name: 'email',
          id: 'email',
          label: translate('pages.profil.emailLabel'),
          required: true,
          placeholder: myProfil.email,
          className: 'bg-gray-500/50',
        });

        //TODO: ajouter un champs mdp ?

        const submitButton = Button({
          type: 'submit',
          variant: 'primary',
          className: 'w-full',
          children: translate('pages.profil.submit'),
        });

        form.appendChild(firstnameInfos);
        form.appendChild(lastnameInfos);
        form.appendChild(usernameInfos);
        form.appendChild(emailInfos);
        form.appendChild(submitButton);

        //TODO: ajouter l'envoie de mail pour confirmer le changement de mdp ou @mail
      }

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

  return container;
};
