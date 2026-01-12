import type { ProfilInfos } from '@ft-transcendence/shared-types';

import { translate } from '../../translate';

export const showMessage = (
  container: HTMLElement,
  messageId: string,
  message: string,
  isError: boolean
): void => {
  const messageDiv = container.querySelector(`#${messageId}`) as HTMLElement | null;
  if (messageDiv) {
    messageDiv.textContent = message;
    messageDiv.className = isError
      ? 'p-3 mb-4 rounded bg-red-100 text-red-700 border border-red-300'
      : 'p-3 mb-4 rounded bg-green-100 text-green-700 border border-green-300';
    messageDiv.classList.remove('hidden');
    setTimeout(() => {
      if (messageDiv) {
        messageDiv.classList.add('hidden');
      }
    }, 5000);
  }
};

export const fillProfileForm = (container: HTMLElement, profil: ProfilInfos): void => {
  const firstnameInput = container.querySelector('#firstname') as HTMLInputElement | null;
  const lastnameInput = container.querySelector('#lastname') as HTMLInputElement | null;
  const usernameInput = container.querySelector('#username') as HTMLInputElement | null;
  const emailInput = container.querySelector('#email') as HTMLInputElement | null;

  if (firstnameInput) firstnameInput.value = profil.firstname ?? '';
  if (lastnameInput) lastnameInput.value = profil.lastname ?? '';
  if (usernameInput) usernameInput.value = profil.username ?? '';
  if (emailInput) emailInput.value = profil.email ?? '';
};

export const handleApiError = async (
  response: Response,
  errorKey: string,
  container: HTMLElement,
  messageId: string
): Promise<boolean> => {
  if (response.status === 401 || response.status === 403) {
    const { apiRefresh } = await import('../../utils/auth');
    const refreshed = await apiRefresh().catch(() => false);
    if (!refreshed) {
      showMessage(
        container,
        messageId,
        translate(errorKey).replace('{message}', 'Authentication failed'),
        true
      );
      setTimeout(() => {
        window.history.pushState({}, '', '/connect?typeForm=0');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, 2000);
      return false;
    }
    return true;
  }

  const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
  showMessage(
    container,
    messageId,
    translate(errorKey).replace('{message}', errorData.error || 'Request failed'),
    true
  );
  return false;
};
