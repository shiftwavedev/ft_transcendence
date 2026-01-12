import { API_BASE } from '../config';

export type ApiMethod = 'GET' | 'POST';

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
 * Ensure we have a CSRF token cookie and return its value.
 * Fetches from GET /api/csrf if not present.
 */
async function getOrFetchCsrfToken(apiBase: string = API_BASE): Promise<string | undefined> {
  const existing = getCookie('csrfToken');
  if (existing) return existing;
  await fetch(`${apiBase}/api/csrf`, { credentials: 'include' });
  return getCookie('csrfToken');
}

/**
 * Enhanced fetch helper that supports GET and POST with proper authentication.
 * - Automatically includes credentials (cookies) for all requests
 * - For POST requests, automatically adds CSRF token protection
 * - For GET: call `fetchApi<T>(url)` or `fetchApi<T>(url, 'GET')`
 * - For POST: call `fetchApi<T>(url, 'POST', body)` - body will be JSON-stringified
 *   unless it's FormData or URLSearchParams
 */
export async function fetchApi<T>(
  url: string,
  method: ApiMethod = 'GET',
  body?: unknown
): Promise<T> {
  const init: RequestInit = {
    method,
    credentials: 'include', // Always include credentials for cookie-based auth
  };

  const headers: Record<string, string> = {};

  if (method === 'POST') {
    // Get CSRF token for POST requests
    const csrfToken = await getOrFetchCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    if (body instanceof FormData) {
      // Let browser set Content-Type with boundary for FormData
      init.body = body as BodyInit;
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
  }

  // Add headers if any were set
  if (Object.keys(headers).length > 0) {
    init.headers = headers;
  }

  const response = await fetch(url, init);

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}
