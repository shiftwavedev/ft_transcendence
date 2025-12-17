export const API_BASE = 'http://localhost:8000';

export function getCookie(name: string): string | undefined {
  const cookies = document.cookie ? document.cookie.split('; ') : [];
  for (const c of cookies) {
    const idx = c.indexOf('=');
    const k = idx >= 0 ? c.slice(0, idx) : c;
    if (k === name) return decodeURIComponent(idx >= 0 ? c.slice(idx + 1) : '');
  }
  return undefined;
}

/**
 * Ensure we have a CSRF cookie, and return its value.
 * Uses the backend endpoint `GET /api/csrf`.
 */
export async function getOrFetchCsrfToken(apiBase: string = API_BASE): Promise<string | undefined> {
  const existing = getCookie('csrfToken');
  if (existing) return existing;
  await fetch(`${apiBase}/api/csrf`, { credentials: 'include' });
  return getCookie('csrfToken');
}

/**
 * Fetch helper for our API:
 * - always sends cookies (`credentials: 'include'`)
 * - for non-GET methods, attaches `x-csrf-token`
 */
export async function apiFetch(
  path: string,
  init: RequestInit = {},
  apiBase: string = API_BASE
): Promise<Response> {
  const url =
    path.startsWith('http://') || path.startsWith('https://') ? path : `${apiBase}${path}`;
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);

  const needsCsrf = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
  if (needsCsrf) {
    const csrf = await getOrFetchCsrfToken(apiBase);
    if (csrf) headers.set('x-csrf-token', csrf);
  }

  return fetch(url, {
    ...init,
    method,
    headers,
    credentials: 'include',
  });
}

export async function apiLogout(apiBase: string = API_BASE): Promise<void> {
  await apiFetch('/api/logout', { method: 'POST' }, apiBase);
}

export async function apiRefresh(apiBase: string = API_BASE): Promise<boolean> {
  const res = await apiFetch('/api/refresh', { method: 'POST' }, apiBase);
  return res.ok;
}
