import type {
  ChangePasswordRequest,
  DeleteAccountRequest,
  GdprExportData,
  GdprExportResponse,
  ProfilInfos,
  RefreshSessionInfo,
  SessionsResponse,
} from '@ft-transcendence/shared-types';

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

export const changePassword = async (
  data: ChangePasswordRequest
): Promise<{ success: boolean; error?: string }> => {
  try {
    const response = await apiFetch('/api/change-password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));

      if (response.status === 401 || response.status === 403) {
        const errorMessage = errorData.error || '';
        if (errorMessage.includes('Current password is incorrect')) {
          return { success: false, error: errorMessage };
        }
        const refreshed = await apiRefresh().catch(() => false);
        if (refreshed) {
          return await changePassword(data);
        }
        return { success: false, error: 'Authentication failed' };
      }

      return { success: false, error: errorData.error || 'Password change failed' };
    }

    return { success: true };
  } catch (err) {
    console.error('[Error Change Password]: ', err);
    return { success: false, error: 'Network error occurred' };
  }
};

export const deleteAccount = async (
  data: DeleteAccountRequest
): Promise<{ success: boolean; error?: string }> => {
  try {
    const response = await apiFetch('/api/delete-account', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));

      if (response.status === 401 || response.status === 403) {
        const errorMessage = errorData.error || '';
        if (errorMessage.includes('Password is incorrect')) {
          return { success: false, error: errorMessage };
        }
        const refreshed = await apiRefresh().catch(() => false);
        if (refreshed) {
          return await deleteAccount(data);
        }
        return { success: false, error: 'Authentication failed' };
      }

      return { success: false, error: errorData.error || 'Account deletion failed' };
    }

    return { success: true };
  } catch (err) {
    console.error('[Error Delete Account]: ', err);
    return { success: false, error: 'Network error occurred' };
  }
};

export const getSessions = async (): Promise<{
  success: boolean;
  data?: { sessions: RefreshSessionInfo[]; currentJti: string | null };
  error?: string;
}> => {
  try {
    const response = await apiFetch('/api/sessions', {
      method: 'GET',
    });

    if (response.status === 401 || response.status === 403) {
      const refreshed = await apiRefresh().catch(() => false);
      if (refreshed) {
        return await getSessions();
      }
      return { success: false, error: 'Authentication failed' };
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      return { success: false, error: errorData.error || 'Failed to fetch sessions' };
    }

    const data = (await response.json()) as SessionsResponse;
    return { success: true, data: data.data };
  } catch (err) {
    console.error('[Error Fetch Sessions]: ', err);
    return { success: false, error: 'Network error occurred' };
  }
};

export const revokeSession = async (jti: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const response = await apiFetch(`/api/sessions/${jti}`, {
      method: 'DELETE',
    });

    if (response.status === 401 || response.status === 403) {
      const refreshed = await apiRefresh().catch(() => false);
      if (refreshed) {
        return await revokeSession(jti);
      }
      return { success: false, error: 'Authentication failed' };
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      return { success: false, error: errorData.error || 'Failed to revoke session' };
    }

    return { success: true };
  } catch (err) {
    console.error('[Error Revoke Session]: ', err);
    return { success: false, error: 'Network error occurred' };
  }
};

export const revokeOtherSessions = async (): Promise<{
  success: boolean;
  error?: string;
}> => {
  try {
    const response = await apiFetch('/api/sessions/others', {
      method: 'DELETE',
    });

    if (response.status === 401 || response.status === 403) {
      const refreshed = await apiRefresh().catch(() => false);
      if (refreshed) {
        return await revokeOtherSessions();
      }
      return { success: false, error: 'Authentication failed' };
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      return { success: false, error: errorData.error || 'Failed to revoke other sessions' };
    }

    return { success: true };
  } catch (err) {
    console.error('[Error Revoke Other Sessions]: ', err);
    return { success: false, error: 'Network error occurred' };
  }
};

export const exportUserData = async (): Promise<{
  success: boolean;
  data?: GdprExportData;
  error?: string;
}> => {
  try {
    const response = await apiFetch('/api/gdpr/export', {
      method: 'GET',
    });

    if (response.status === 401 || response.status === 403) {
      const refreshed = await apiRefresh().catch(() => false);
      if (refreshed) {
        return await exportUserData();
      }
      return { success: false, error: 'Authentication failed' };
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      return { success: false, error: errorData.error || 'Failed to export data' };
    }

    const data = (await response.json()) as GdprExportResponse;
    return { success: true, data: data.data };
  } catch (err) {
    console.error('[Error Export Data]: ', err);
    return { success: false, error: 'Network error occurred' };
  }
};
