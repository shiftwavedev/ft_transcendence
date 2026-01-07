import { translate } from '../../translate';

import { deleteAccount } from './api';
import { showMessage } from './utils';

export const getDeleteAccountHTML = (): string => {
  return `
    <Card id="delete-account-panel" class="tab-panel w-full hidden">
      <h2 class="text-xl font-semibold mb-4 text-red-600">${translate('pages.profil.tabs.deleteAccount')}</h2>
      <form id="delete-account-form" method="DELETE" class="flex flex-col space-y-4">
        <div id="delete-account-message" class="hidden"></div>
        <div class="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p class="text-red-800 font-semibold mb-2">${translate('pages.profil.deleteAccount.warning')}</p>
          <p class="text-sm text-red-700">${translate('pages.profil.deleteAccount.confirmation')}</p>
        </div>
        <div>
          <label for="password" class="block mb-1">${translate('pages.profil.deleteAccount.passwordLabel')}</label>
          <input type="password" name="password" id="password" class="w-full bg-gray-200/50 p-2 rounded" />
        </div>
        <Button type="submit" variant="danger" className="w-full mt-4" children="${translate('pages.profil.deleteAccount.submit')}" />
      </form>
    </Card>
  `;
};

export const setupDeleteAccount = (container: HTMLElement): void => {
  const form = container.querySelector('#delete-account-form') as HTMLFormElement | null;
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);

    const password = (formData.get('password') as string)?.trim();

    if (!password) {
      showMessage(
        container,
        'delete-account-message',
        translate('pages.profil.deleteAccount.error').replace('{message}', 'Password is required'),
        true
      );
      return;
    }

    const confirmed = window.confirm(
      translate('pages.profil.deleteAccount.warning') +
        '\n\n' +
        translate('pages.profil.deleteAccount.confirmation') +
        '\n\n' +
        'This action cannot be undone. Are you sure you want to delete your account?'
    );

    if (!confirmed) {
      return;
    }

    const result = await deleteAccount({ password });

    if (!result.success) {
      if (result.error === 'Authentication failed') {
        const { apiRefresh } = await import('../../utils/auth');
        const refreshed = await apiRefresh().catch(() => false);
        if (refreshed) {
          const retryResult = await deleteAccount({ password });
          if (retryResult.success) {
            setTimeout(() => {
              window.history.pushState({}, '', '/');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }, 1000);
          } else {
            showMessage(
              container,
              'delete-account-message',
              translate('pages.profil.deleteAccount.error').replace(
                '{message}',
                retryResult.error || 'Account deletion failed'
              ),
              true
            );
          }
        } else {
          showMessage(
            container,
            'delete-account-message',
            translate('pages.profil.deleteAccount.error').replace(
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
          'delete-account-message',
          translate('pages.profil.deleteAccount.error').replace(
            '{message}',
            result.error || 'Account deletion failed'
          ),
          true
        );
      }
      return;
    }

    setTimeout(() => {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, 1000);
  });
};
