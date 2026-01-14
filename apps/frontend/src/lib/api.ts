import type { RegisterInfos, User } from '@ft-transcendence/shared-types';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

/**
 * API Error class for typed error handling
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Get a cookie value by name
 */
function getCookie(name: string): string | undefined {
  const cookies = document.cookie ? document.cookie.split('; ') : [];
  for (const c of cookies) {
    const idx = c.indexOf('=');
    const k = idx >= 0 ? c.slice(0, idx) : c;
    if (k === name) return decodeURIComponent(idx >= 0 ? c.slice(idx + 1) : '');
  }
  return undefined;
}

/**
 * Ensure we have a CSRF token cookie and return its value
 * Fetches from GET /api/csrf if not present
 */
async function getOrFetchCsrfToken(): Promise<string | undefined> {
  const existing = getCookie('csrfToken');
  if (existing) return existing;
  await fetch(`${API_BASE}/api/csrf`, { credentials: 'include' });
  return getCookie('csrfToken');
}

/**
 * Generic fetch helper with proper error handling
 */
async function fetchApi<T>(
  url: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  body?: unknown
): Promise<T> {
  const init: RequestInit = {
    method,
    credentials: 'include',
  };

  const headers: Record<string, string> = {};

  if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
    const csrfToken = await getOrFetchCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    if (body instanceof FormData) {
      init.body = body as BodyInit;
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
  }

  if (Object.keys(headers).length > 0) {
    init.headers = headers;
  }

  const response = await fetch(url, init);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.message || `HTTP error! status: ${response.status}`,
      response.status,
      data
    );
  }

  return data;
}

export const api = {
  /**
   * Get current authenticated user
   */
  getCurrentUser: async (): Promise<User | null> => {
    try {
      const response = await fetchApi<{
        statusCode: number;
        message: string;
        data: { id: number; username: string };
        profil: { firstname: string; lastname: string; username: string; email: string };
      }>(`${API_BASE}/api/profile`);

      return {
        id: response.data.id,
        username: response.profil.username,
        email: response.profil.email,
        firstname: response.profil.firstname,
        lastname: response.profil.lastname,
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return null;
      }
      throw error;
    }
  },

  /**
   * Login with credentials
   */
  login: async (credentials: { username: string; password: string }): Promise<User> => {
    const response = await fetchApi<{
      statusCode: number;
      message: string;
      data: { username: string };
    }>(`${API_BASE}/api/login`, 'POST', credentials);

    // After login, fetch full profile
    return api.getCurrentUser().then((user) => {
      if (!user) throw new Error('Failed to fetch user after login');
      return user;
    });
  },

  /**
   * Register new user
   */
  register: async (data: RegisterInfos): Promise<User> => {
    const response = await fetchApi<{
      statusCode: number;
      message: string;
      data: { firstname: string; lastname: string; username: string; email: string };
      saveId: number;
    }>(`${API_BASE}/api/register`, 'POST', data);

    return {
      id: response.saveId,
      username: response.data.username,
      email: response.data.email,
      firstname: response.data.firstname,
      lastname: response.data.lastname,
    };
  },

  /**
   * Logout current user
   */
  logout: async (): Promise<void> => {
    return fetchApi<void>(`${API_BASE}/api/logout`, 'POST');
  },

  /**
   * Update user profile
   */
  updateProfile: async (data: Partial<User>): Promise<User> => {
    return fetchApi<User>(`${API_BASE}/api/edit`, 'PUT', data);
  },

  /**
   * Change user password
   */
  changePassword: async (data: {
    oldPassword: string;
    newPassword: string;
    newPasswordConfirm: string;
  }): Promise<void> => {
    return fetchApi<void>(`${API_BASE}/api/change-password`, 'PUT', data);
  },

  /**
   * Get active sessions
   */
  getSessions: async (): Promise<{
    sessions: Array<{
      jti: string;
      createdAtMs: number;
      expiresAtMs: number;
      userAgent?: string;
      isCurrent?: boolean;
    }>;
  }> => {
    const response = await fetchApi<{
      statusCode: number;
      message: string;
      data: {
        sessions: Array<{
          jti: string;
          createdAtMs: number;
          expiresAtMs: number;
          userAgent?: string;
          isCurrent?: boolean;
        }>;
        currentJti: string | null;
      };
    }>(`${API_BASE}/api/sessions`, 'GET');

    return {
      sessions: response.data.sessions,
    };
  },

  /**
   * Revoke a specific session
   */
  revokeSession: async (jti: string): Promise<void> => {
    return fetchApi<void>(`${API_BASE}/api/sessions/${jti}`, 'DELETE');
  },

  /**
   * Revoke all other sessions except current
   */
  revokeOtherSessions: async (): Promise<void> => {
    return fetchApi<void>(`${API_BASE}/api/sessions/others`, 'DELETE');
  },

  /**
   * Export user data (GDPR)
   */
  exportUserData: async (): Promise<unknown> => {
    return fetchApi<unknown>(`${API_BASE}/api/gdpr/export`, 'GET');
  },

  /**
   * Delete user account
   */
  deleteAccount: async (data: { password: string }): Promise<void> => {
    return fetchApi<void>(`${API_BASE}/api/delete-account`, 'DELETE', data);
  },
};
