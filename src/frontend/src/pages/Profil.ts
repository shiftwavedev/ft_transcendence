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
  const urlEdit = 'http://localhost:8000/api/edit';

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
        
        <div class="w-full max-w-md mb-4 rounded-lg">
          <div class="flex border-b border-gray-200">
            <Button
              type="button"
              variant="secondary"
              data-tab="personal-information"
              className="tab-button flex-1 px-4 py-2 text-sm font-medium text-center border-b-2 border-blue-600 text-blue-600! rounded-none rounded-t-md bg-blue-50! hover:bg-blue-50! hover:text-blue-600!"
              children="${translate('pages.profil.tabs.personalInformation')}"
            />
            <Button
              type="button"
              variant="secondary"
              data-tab="change-password"
              className="tab-button flex-1 px-4 py-2 text-sm font-medium text-center border-b-2 border-transparent text-gray-500! hover:text-gray-700! hover:border-gray-300 rounded-none rounded-t-md bg-transparent! hover:bg-gray-50!"
              children="${translate('pages.profil.tabs.changePassword')}"
            />
            <Button
              type="button"
              variant="secondary"
              data-tab="delete-account"
              className="tab-button flex-1 px-4 py-2 text-sm font-medium text-center border-b-2 border-transparent text-gray-500! hover:text-gray-700! hover:border-gray-300 rounded-none rounded-t-md bg-transparent! hover:bg-gray-50!"
              children="${translate('pages.profil.tabs.deleteAccount')}"
            />
          </div>
        </div>

        <Card id="personal-information-panel" class="tab-panel w-full max-w-md">
          <form id="connect-form" method="POST" class="flex flex-col space-y-4">
            <div>
              <label for="firstname" class="block mb-1">${translate('pages.profil.personalInformation.firstnameLabel')}</label>
              <input type="text" name="firstname" id="firstname" class="w-full bg-gray-200/50 p-2 cursor-not-allowed rounded" disabled />
            </div>
            <div>
              <label for="lastname" class="block mb-1">${translate('pages.profil.personalInformation.lastnameLabel')}</label>
              <input type="text" name="lastname" id="lastname" class="w-full bg-gray-200/50 p-2 cursor-not-allowed rounded" disabled />
            </div>
            <div>
              <label for="username" class="block mb-1">${translate('pages.profil.personalInformation.usernameLabel')}</label>
              <input type="text" name="username" id="username" class="w-full bg-gray-200/50 p-2 cursor-not-allowed rounded" disabled />
            </div>
            <div>
              <label for="email" class="block mb-1">${translate('pages.profil.personalInformation.emailLabel')}</label>
              <input type="text" name="email" id="email" class="w-full bg-gray-200/50 p-2 rounded" />
            </div>
            <Button type="submit" variant="primary" className="w-full mt-4" children="${translate('pages.profil.personalInformation.submit')}" />
          </form>
        </Card>

        <Card id="change-password-panel" class="tab-panel w-full max-w-md hidden">
          <form id="change-password-form" method="POST" class="flex flex-col space-y-4">
            <div>
              <label for="old-password" class="block mb-1">${translate('pages.profil.changePassword.oldPasswordLabel')}</label>
              <input type="password" name="old-password" id="old-password" class="w-full bg-gray-200/50 p-2 rounded" />
            </div>
            <div>
              <label for="new-password" class="block mb-1">${translate('pages.profil.changePassword.newPasswordLabel')}</label>
              <input type="password" name="new-password" id="new-password" class="w-full bg-gray-200/50 p-2 rounded" />
            </div>
            <div>
              <label for="new-password-confirm" class="block mb-1">${translate('pages.profil.changePassword.newPasswordConfirmLabel')}</label>
              <input type="password" name="new-password-confirm" id="new-password-confirm" class="w-full bg-gray-200/50 p-2 rounded" />
            </div>
            <Button type="submit" variant="primary" className="w-full mt-4" children="${translate('pages.profil.changePassword.submit')}" />
          </form>
        </Card>

        <Card id="delete-account-panel" class="tab-panel w-full max-w-md hidden">
          <form id="delete-account-form" method="POST" class="flex flex-col space-y-4">
            <div class="mb-4">
              <p class="text-gray-600 font-semibold mb-2">${translate('pages.profil.deleteAccount.warning')}</p>
              <p class="text-sm text-gray-600">${translate('pages.profil.deleteAccount.confirmation')}</p>
            </div>
            <div>
              <label for="password" class="block mb-1">${translate('pages.profil.deleteAccount.passwordLabel')}</label>
              <input type="password" name="password" id="password" class="w-full bg-gray-200/50 p-2 rounded" />
            </div>
            <Button type="submit" variant="danger" className="w-full mt-4" children="${translate('pages.profil.deleteAccount.submit')}" />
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
      editProfil();
    } catch (err) {
      console.error('[Error Fetch]: ', err);
      setTimeout(() => {
        window.history.pushState({}, '', '/404');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, 1000);
    }
  };

  function getCookie(name: string): string | undefined {
    // On ajoute "; " pour gérer le cas où le cookie est le premier de la liste
    const value = `; ${document.cookie}`;

    // On split pour isoler la partie après le nom du cookie
    const parts: string[] = value.split(`; ${name}=`);

    // On vérifie que le tableau a bien 2 éléments (le nom a été trouvé)
    if (parts.length === 2) {
      // parts.pop() peut théoriquement renvoyer undefined, donc on sécurise
      const lastPart = parts.pop();
      return lastPart?.split(';').shift();
    }

    return undefined;
  }

  const editProfil = async () => {
    const form = document.getElementById('connect-form') as HTMLFormElement | null;
    const token = getCookie('csrfToken');

    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const formData = new FormData(form);
        const data = {
          firstname: (formData.get('firstname') as string) || '',
          lastname: (formData.get('lastname') as string) || '',
          username: (formData.get('username') as string) || '',
          email: (formData.get('email') as string) || '',
        };

        if (token) {
          try {
            fetch(urlEdit, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'x-csrf-token': token,
              },
              credentials: 'include',
              body: JSON.stringify(data),
            }).then((res) => {
              console.log(res);
              console.log(res.body);
            });
          } catch (err) {
            console.error('[Error Fetch]: ', err);
            setTimeout(() => {
              window.history.pushState({}, '', '/404');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }, 1000);
          }
        } else {
          console.error("CSRF Token introuvable. L'utilisateur n'est peut-être pas connecté.");
        }
      });
    }
  };

  checkAuthToken();

  // Tab switching functionality
  const setupTabs = () => {
    const tabButtons = container.querySelectorAll('.tab-button');
    const tabPanels = container.querySelectorAll('.tab-panel');

    const switchTab = (targetTab: string) => {
      // Hide all panels
      tabPanels.forEach((panel) => {
        panel.classList.add('hidden');
      });

      // Remove active styles from all buttons
      tabButtons.forEach((button) => {
        button.classList.remove('border-blue-600', 'text-blue-600!', 'bg-blue-50!');
        button.classList.add('border-transparent', 'text-gray-500!', 'bg-transparent!');
      });

      // Show target panel
      const targetPanel = container.querySelector(`#${targetTab}-panel`);
      if (targetPanel) {
        targetPanel.classList.remove('hidden');
      }

      // Add active styles to clicked button
      const activeButton = container.querySelector(`[data-tab="${targetTab}"]`);
      if (activeButton) {
        activeButton.classList.remove('border-transparent', 'text-gray-500!', 'bg-transparent!');
        activeButton.classList.add('border-blue-600', 'text-blue-600!', 'bg-blue-50!');
      }
    };

    // Add click handlers to tab buttons
    tabButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const targetTab = button.getAttribute('data-tab');
        if (targetTab) {
          switchTab(targetTab);
        }
      });
    });
  };

  setupTabs();

  return container;
};
