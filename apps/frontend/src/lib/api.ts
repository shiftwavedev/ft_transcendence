import type { User } from '@ft-transcendence/shared-types';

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
  method: 'GET' | 'POST' = 'GET',
  body?: unknown
): Promise<T> {
  const init: RequestInit = {
    method,
    credentials: 'include',
  };

  const headers: Record<string, string> = {};

  if (method === 'POST') {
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
      return await fetchApi<User>(`${API_BASE}/api/auth/me`);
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
    return fetchApi<User>(`${API_BASE}/api/auth/login`, 'POST', credentials);
  },

  /**
   * Register new user
   */
  register: async (data: { username: string; email: string; password: string }): Promise<User> => {
    return fetchApi<User>(`${API_BASE}/api/auth/register`, 'POST', data);
  },

  /**
   * Logout current user
   */
  logout: async (): Promise<void> => {
    return fetchApi<void>(`${API_BASE}/api/auth/logout`, 'POST');
  },

  /**
   * Update user profile
   */
  updateProfile: async (data: Partial<User>): Promise<User> => {
    return fetchApi<User>(`${API_BASE}/api/edit`, 'POST', data);
  },

  /**
   * Change user password
   */
  changePassword: async (data: {
    oldPassword: string;
    newPassword: string;
    newPasswordConfirm: string;
  }): Promise<void> => {
    return fetchApi<void>(`${API_BASE}/api/change-password`, 'POST', data);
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
    return fetchApi<{
      sessions: Array<{
        jti: string;
        createdAtMs: number;
        expiresAtMs: number;
        userAgent?: string;
        isCurrent?: boolean;
      }>;
    }>(`${API_BASE}/api/sessions`, 'GET');
  },

  /**
   * Revoke a specific session
   */
  revokeSession: async (jti: string): Promise<void> => {
    return fetchApi<void>(`${API_BASE}/api/sessions/${jti}`, 'POST', { action: 'revoke' });
  },

  /**
   * Revoke all other sessions except current
   */
  revokeOtherSessions: async (): Promise<void> => {
    return fetchApi<void>(`${API_BASE}/api/sessions/revoke-all-others`, 'POST');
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
    return fetchApi<void>(`${API_BASE}/api/gdpr/delete`, 'POST', data);
  },
};
