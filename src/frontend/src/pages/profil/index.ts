import { renderHTML, Card, Header, Navigation, Button } from '../../components';
import type { RouteParams } from '../../router';
import { translate } from '../../translate';

import { getProfile } from './api';
import { getPersonalInformationHTML, setupPersonalInformation } from './personal-information';

export const ProfilPage = (_params: RouteParams): HTMLElement => {
  const navigationLinks = [
    { href: '/', text: translate('nav.home') },
    { href: '/about', text: translate('nav.about') },
  ];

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

        ${getPersonalInformationHTML()}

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

  const setupTabs = (): void => {
    const tabButtons = container.querySelectorAll('.tab-button');
    const tabPanels = container.querySelectorAll('.tab-panel');

    const switchTab = (targetTab: string) => {
      tabPanels.forEach((panel) => {
        panel.classList.add('hidden');
      });

      tabButtons.forEach((button) => {
        button.classList.remove('border-blue-600', 'text-blue-600!', 'bg-blue-50!');
        button.classList.add('border-transparent', 'text-gray-500!', 'bg-transparent!');
      });

      const targetPanel = container.querySelector(`#${targetTab}-panel`);
      if (targetPanel) {
        targetPanel.classList.remove('hidden');
      }

      const activeButton = container.querySelector(`[data-tab="${targetTab}"]`);
      if (activeButton) {
        activeButton.classList.remove('border-transparent', 'text-gray-500!', 'bg-transparent!');
        activeButton.classList.add('border-blue-600', 'text-blue-600!', 'bg-blue-50!');
      }
    };

    tabButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const targetTab = button.getAttribute('data-tab');
        if (targetTab) {
          switchTab(targetTab);
        }
      });
    });
  };

  const initialize = async () => {
    const profile = await getProfile();
    if (profile) {
      setupPersonalInformation(container, profile);
    }
    setupTabs();
  };

  initialize();

  return container;
};
