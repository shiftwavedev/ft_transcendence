import { translate } from '../../translate';

import { changePassword } from './api';
import { showMessage } from './utils';

export const getChangePasswordHTML = (): string => {
  return `
    <Card id="change-password-panel" class="tab-panel w-full hidden">
      <h2 class="text-xl font-semibold mb-4">${translate('pages.profil.tabs.changePassword')}</h2>
      <form id="change-password-form" method="PUT" class="flex flex-col space-y-4">
        <div id="change-password-message" class="hidden"></div>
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
  `;
};

export const setupChangePassword = (container: HTMLElement): void => {
  const form = container.querySelector('#change-password-form') as HTMLFormElement | null;
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    const oldPassword = (formData.get('old-password') as string)?.trim();
    const newPassword = (formData.get('new-password') as string)?.trim();
    const newPasswordConfirm = (formData.get('new-password-confirm') as string)?.trim();

    if (!oldPassword || !newPassword || !newPasswordConfirm) {
      showMessage(
        container,
        'change-password-message',
        translate('pages.profil.changePassword.error').replace(
          '{message}',
          'All fields are required'
        ),
        true
      );
      return;
    }

    if (newPassword !== newPasswordConfirm) {
      showMessage(
        container,
        'change-password-message',
        translate('pages.profil.changePassword.error').replace(
          '{message}',
          'New password and confirmation do not match'
        ),
        true
      );
      return;
    }

    const result = await changePassword({
      oldPassword,
      newPassword,
      newPasswordConfirm,
    });

    if (!result.success) {
      if (result.error === 'Authentication failed') {
        const { apiRefresh } = await import('../../utils/auth');
        const refreshed = await apiRefresh().catch(() => false);
        if (refreshed) {
          const retryResult = await changePassword({
            oldPassword,
            newPassword,
            newPasswordConfirm,
          });
          if (retryResult.success) {
            form.reset();
            showMessage(
              container,
              'change-password-message',
              translate('pages.profil.changePassword.success'),
              false
            );
          } else {
            showMessage(
              container,
              'change-password-message',
              translate('pages.profil.changePassword.error').replace(
                '{message}',
                retryResult.error || 'Password change failed'
              ),
              true
            );
          }
        } else {
          showMessage(
            container,
            'change-password-message',
            translate('pages.profil.changePassword.error').replace(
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
          'change-password-message',
          translate('pages.profil.changePassword.error').replace(
            '{message}',
            result.error || 'Password change failed'
          ),
          true
        );
      }
      return;
    }

    form.reset();
    showMessage(
      container,
      'change-password-message',
      translate('pages.profil.changePassword.success'),
      false
    );
  });
};
