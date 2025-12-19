import type { ProfilInfos } from '@ft-transcendence/shared';

import { renderHTML, Card, Header, Navigation, Button } from '../components';
import type { RouteParams } from '../router';
import { translate } from '../translate';
import { apiFetch, apiRefresh } from '../utils/auth';

export const ProfilPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
  ];

  const url = 'http://localhost:8000/api/profile';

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
         
            <form id="connect-form" method="POST" class="flex flex-col">
              <label for="firstname">First name:</label>
              <input type="text" name="firstname" id="firstname" class="bg-gray-200/50 p-1 cursor-not-allowed mb-2" disabled />
              <label for="lastname">Last name:</label>
              <input type="text" name="lastname" id="lastname" class="bg-gray-200/50 p-1 cursor-not-allowed mb-2" disabled />
              <label for="username">Username:</label>
              <input type="text" name="username" id="username" class="bg-gray-200/50 p-1 cursor-not-allowed mb-2" disabled />
              <label for="email">Email:</label>
              <input type="text" name="email" id="email" class="bg-gray-200/50 p-1 mb-5"/>
              <Button type="submit" variant="primary" className="w-full" children="${translate('pages.profil.submit')}" />
            </form>

        </Card>
      </div>
    </div>
  `;

  const container = renderHTML(html, {
    Navigation: Navigation as (props: Record<string, unknown>) => HTMLElement,
    Header: Header as (props: Record<string, unknown>) => HTMLElement,
    Card: Card as (props: Record<string, unknown>) => HTMLElement,
    Button: Button as (props: Record<string, unknown>) => HTMLElement,
  });

  const checkAuthToken = async () => {
    try {
      const fillForm = (profil: ProfilInfos) => {
        (container.querySelector('#firstname') as HTMLInputElement | null)!.value =
          profil.firstname ?? '';
        (container.querySelector('#lastname') as HTMLInputElement | null)!.value =
          profil.lastname ?? '';
        (container.querySelector('#username') as HTMLInputElement | null)!.value =
          profil.username ?? '';
        (container.querySelector('#email') as HTMLInputElement | null)!.value = profil.email ?? '';
      };

      const getProfileAndFill = async () => {
        const response = await apiFetch(url, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (response.status === 401 || response.status === 403) {
          const refreshed = await apiRefresh().catch(() => false);
          if (refreshed) {
            return await getProfileAndFill();
          }
          console.error('[Error Authentication]: No valid token found');
          setTimeout(() => {
            window.history.pushState({}, '', '/connect?typeForm=0');
            window.dispatchEvent(new PopStateEvent('popstate'));
          }, 1000);
          return;
        }

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        fillForm(data.profil);
        return data;
      };

      await getProfileAndFill();
    } catch (err) {
      console.error('[Error Fetch]: ', err);
      setTimeout(() => {
        window.history.pushState({}, '', '/404');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, 1000);
    }
  };

  checkAuthToken();

  return container;
};
