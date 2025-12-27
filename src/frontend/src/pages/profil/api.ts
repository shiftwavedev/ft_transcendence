import type { ProfilInfos } from '@ft-transcendence/shared';

import { apiFetch, apiRefresh } from '../../utils/auth';

export const getProfile = async (): Promise<ProfilInfos | null> => {
  try {
    const response = await apiFetch('/api/profile', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (response.status === 401 || response.status === 403) {
      const refreshed = await apiRefresh().catch(() => false);
      if (refreshed) {
        return await getProfile();
      }
      console.error('[Error Authentication]: No valid token found');
      setTimeout(() => {
        window.history.pushState({}, '', '/connect?typeForm=0');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, 1000);
      return null;
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.profil;
  } catch (err) {
    console.error('[Error Fetch Profile]: ', err);
    setTimeout(() => {
      window.history.pushState({}, '', '/404');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, 1000);
    return null;
  }
};

export const updateProfile = async (
  data: Partial<ProfilInfos>
): Promise<{ success: boolean; data?: ProfilInfos; error?: string }> => {
  try {
    const response = await apiFetch('/api/edit', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (response.status === 401 || response.status === 403) {
      const refreshed = await apiRefresh().catch(() => false);
      if (refreshed) {
        return await updateProfile(data);
      }
      return { success: false, error: 'Authentication failed' };
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      return { success: false, error: errorData.error || 'Update failed' };
    }

    const responseData = await response.json();
    return { success: true, data: responseData.data };
  } catch (err) {
    console.error('[Error Update Profile]: ', err);
    return { success: false, error: 'Network error occurred' };
  }
};
