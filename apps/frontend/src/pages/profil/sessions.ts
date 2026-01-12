import type { RefreshSessionInfo } from '@ft-transcendence/shared-types';

import { translate } from '../../translate';

import { getSessions, revokeOtherSessions, revokeSession } from './api';
import { showMessage } from './utils';

export const getSessionsHTML = (): string => {
  return `
    <Card id="sessions-panel" class="tab-panel w-full hidden">
      <div id="sessions-message" class="hidden"></div>
      <h2 class="text-xl font-semibold mb-4">${translate('pages.profil.sessions.title')}</h2>
      <div id="sessions-list" class="space-y-3">
        <div class="text-center text-gray-500">${translate('pages.profil.sessions.loading')}</div>
      </div>
      <div id="revoke-all-others-container" class="mt-4 hidden">
        <Button
          type="button"
          variant="secondary"
          id="revoke-all-others-btn"
          className="w-full"
          children="${translate('pages.profil.sessions.revokeAllOthers')}"
        />
      </div>
    </Card>
  `;
};

const formatDate = (timestampMs: number): string => {
  const date = new Date(timestampMs);
  return date.toLocaleString();
};

const renderSessionItem = (session: RefreshSessionInfo): string => {
  const isCurrent = session.isCurrent ?? false;
  const currentBadge = isCurrent
    ? `<span class="inline-block px-2 py-1 text-xs font-semibold rounded bg-blue-100 text-blue-800">${translate('pages.profil.sessions.currentSession')}</span>`
    : '';

  const revokeButton = isCurrent
    ? `<button
        type="button"
        disabled
        class="revoke-session-btn rounded px-6 py-2 font-semibold transition-colors bg-gray-600 hover:bg-gray-700 text-white opacity-50 cursor-not-allowed"
      >${translate('pages.profil.sessions.revokeSession')}</button>`
    : `<button
        type="button"
        data-jti="${session.jti}"
        class="revoke-session-btn rounded px-6 py-2 font-semibold transition-colors bg-gray-600 hover:bg-gray-700 text-white"
      >${translate('pages.profil.sessions.revokeSession')}</button>`;

  return `
    <div class="p-4 border border-gray-200 rounded-lg ${isCurrent ? 'bg-blue-50' : 'bg-white'}">
      <div class="flex items-center justify-between mb-2">
        <div class="flex items-center gap-2">
          ${currentBadge}
        </div>
        ${revokeButton}
      </div>
      <div class="text-sm text-gray-600 space-y-1">
        <div><strong>${translate('pages.profil.sessions.createdAt')}:</strong> ${formatDate(session.createdAtMs)}</div>
        <div><strong>${translate('pages.profil.sessions.expiresAt')}:</strong> ${formatDate(session.expiresAtMs)}</div>
        ${session.userAgent ? `<div><strong>${translate('pages.profil.sessions.userAgent')}:</strong> ${session.userAgent}</div>` : ''}
      </div>
    </div>
  `;
};

const loadSessions = async (container: HTMLElement): Promise<void> => {
  const sessionsList = container.querySelector('#sessions-list') as HTMLElement | null;
  const revokeAllContainer = container.querySelector(
    '#revoke-all-others-container'
  ) as HTMLElement | null;

  if (!sessionsList) return;

  sessionsList.innerHTML = `<div class="text-center text-gray-500">${translate('pages.profil.sessions.loading')}</div>`;

  const result = await getSessions();

  if (!result.success) {
    sessionsList.innerHTML = `<div class="text-center text-red-500">${result.error || translate('pages.profil.sessions.error')}</div>`;
    return;
  }

  if (!result.data || !result.data.sessions || result.data.sessions.length === 0) {
    sessionsList.innerHTML = `<div class="text-center text-gray-500">${translate('pages.profil.sessions.noSessions')}</div>`;
    if (revokeAllContainer) {
      revokeAllContainer.classList.add('hidden');
    }
    return;
  }

  const sessions = result.data.sessions;
  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  if (revokeAllContainer) {
    if (otherSessionsCount > 0) {
      revokeAllContainer.classList.remove('hidden');
    } else {
      revokeAllContainer.classList.add('hidden');
    }
  }

  sessionsList.innerHTML = sessions.map(renderSessionItem).join('');

  const revokeButtons = container.querySelectorAll('.revoke-session-btn');
  revokeButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const jti = button.getAttribute('data-jti');
      if (!jti) return;

      const result = await revokeSession(jti);
      if (result.success) {
        showMessage(
          container,
          'sessions-message',
          translate('pages.profil.sessions.revokedSuccess'),
          false
        );
        await loadSessions(container);
      } else {
        showMessage(
          container,
          'sessions-message',
          translate('pages.profil.sessions.error').replace(
            '{message}',
            result.error || 'Failed to revoke session'
          ),
          true
        );
      }
    });
  });

  const revokeAllBtn = container.querySelector('#revoke-all-others-btn');
  if (revokeAllBtn) {
    revokeAllBtn.addEventListener('click', async () => {
      const result = await revokeOtherSessions();
      if (result.success) {
        showMessage(
          container,
          'sessions-message',
          translate('pages.profil.sessions.revokedSuccess'),
          false
        );
        await loadSessions(container);
      } else {
        showMessage(
          container,
          'sessions-message',
          translate('pages.profil.sessions.error').replace(
            '{message}',
            result.error || 'Failed to revoke sessions'
          ),
          true
        );
      }
    });
  }
};

export const setupSessions = (container: HTMLElement): void => {
  loadSessions(container);
};
