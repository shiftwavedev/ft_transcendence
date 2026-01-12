import type { ProfilInfos } from '@ft-transcendence/shared-types';

import { translate } from '../../translate';

import { updateProfile } from './api';
import { fillProfileForm, showMessage } from './utils';

export const getPersonalInformationHTML = (): string => {
  return `
    <Card id="personal-information-panel" class="tab-panel w-full">
      <h2 class="text-xl font-semibold mb-4">${translate('pages.profil.tabs.personalInformation')}</h2>
      <form id="edit-profile-form" method="PUT" class="flex flex-col space-y-4">
        <div id="edit-profile-message" class="hidden"></div>
        <div>
          <label for="firstname" class="block mb-1">${translate('pages.profil.personalInformation.firstnameLabel')}</label>
          <input type="text" name="firstname" id="firstname" class="w-full bg-gray-200/50 p-2 rounded" />
        </div>
        <div>
          <label for="lastname" class="block mb-1">${translate('pages.profil.personalInformation.lastnameLabel')}</label>
          <input type="text" name="lastname" id="lastname" class="w-full bg-gray-200/50 p-2 rounded" />
        </div>
        <div>
          <label for="username" class="block mb-1">${translate('pages.profil.personalInformation.usernameLabel')}</label>
          <input type="text" name="username" id="username" class="w-full bg-gray-200/50 p-2 rounded" />
        </div>
        <div>
          <label for="email" class="block mb-1">${translate('pages.profil.personalInformation.emailLabel')}</label>
          <input type="text" name="email" id="email" class="w-full bg-gray-200/50 p-2 rounded" />
        </div>
        <Button type="submit" variant="primary" className="w-full mt-4" children="${translate('pages.profil.personalInformation.submit')}" />
      </form>
    </Card>
  `;
};

export const setupPersonalInformation = (
  container: HTMLElement,
  initialProfile: ProfilInfos
): void => {
  fillProfileForm(container, initialProfile);

  const form = container.querySelector('#edit-profile-form') as HTMLFormElement | null;
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    const data: Partial<ProfilInfos> = {};
    const firstname = (formData.get('firstname') as string)?.trim();
    const lastname = (formData.get('lastname') as string)?.trim();
    const username = (formData.get('username') as string)?.trim();
    const email = (formData.get('email') as string)?.trim();

    if (firstname) data.firstname = firstname;
    if (lastname) data.lastname = lastname;
    if (username) data.username = username;
    if (email) data.email = email;

    if (Object.keys(data).length === 0) {
      showMessage(
        container,
        'edit-profile-message',
        translate('pages.profil.personalInformation.error').replace(
          '{message}',
          'No changes provided'
        ),
        true
      );
      return;
    }

    const result = await updateProfile(data);

    if (!result.success) {
      if (result.error === 'Authentication failed') {
        const { apiRefresh } = await import('../../utils/auth');
        const refreshed = await apiRefresh().catch(() => false);
        if (refreshed) {
          const retryResult = await updateProfile(data);
          if (retryResult.success && retryResult.data) {
            fillProfileForm(container, retryResult.data);
            showMessage(
              container,
              'edit-profile-message',
              translate('pages.profil.personalInformation.success'),
              false
            );
          } else {
            showMessage(
              container,
              'edit-profile-message',
              translate('pages.profil.personalInformation.error').replace(
                '{message}',
                retryResult.error || 'Update failed'
              ),
              true
            );
          }
        } else {
          showMessage(
            container,
            'edit-profile-message',
            translate('pages.profil.personalInformation.error').replace(
              '{message}',
              'Authentication failed'
            ),
            true
          );
          setTimeout(() => {
            window.history.pushState({}, '', '/connect?typeForm=0');
            window.dispatchEvent(new PopStateEvent('popstate'));
          }, 2000);
        }
      } else {
        showMessage(
          container,
          'edit-profile-message',
          translate('pages.profil.personalInformation.error').replace(
            '{message}',
            result.error || 'Update failed'
          ),
          true
        );
      }
      return;
    }

    if (result.data) {
      fillProfileForm(container, result.data);
      showMessage(
        container,
        'edit-profile-message',
        translate('pages.profil.personalInformation.success'),
        false
      );
    }
  });
};
