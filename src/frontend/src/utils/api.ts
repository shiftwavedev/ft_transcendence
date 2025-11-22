export type ApiMethod = 'GET' | 'POST';

/**
 * Simple fetch helper that supports GET and POST.
 * - For GET: call `fetchApi<T>(url)` or `fetchApi<T>(url, 'GET')`.
 * - For POST: call `fetchApi<T>(url, 'POST', body)`; body will be JSON-stringified
 *   unless it's FormData or URLSearchParams.
 */
export async function fetchApi<T>(
  url: string,
  method: ApiMethod = 'GET',
  body?: unknown
): Promise<T> {
  const init: RequestInit = { method };

  if (method === 'POST') {
    if (body instanceof FormData) {
      init.body = body as BodyInit;
    } else if (body !== undefined) {
      init.headers = { 'Content-Type': 'application/json' };
      init.body = JSON.stringify(body);
    }
  }

  const response = await fetch(url, init);

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}
