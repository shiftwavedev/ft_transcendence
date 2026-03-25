import { errorResponseSchema } from '@ft-transcendence/shared-types';
import type { ZodSchema } from 'zod';
import { API_BASE } from '../config';

/**
 * Enhanced API Error class with field-level validation errors
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown,
    public fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /**
   * Create ApiError from HTTP response data
   * Parses standardized error response format
   */
  static fromResponse(status: number, data: unknown): ApiError {
    // Try to parse as standard error response
    const parseResult = errorResponseSchema.safeParse(data);
    if (parseResult.success) {
      const fieldErrors: Record<string, string> = {};
      parseResult.data.details?.forEach(({ field, message }) => {
        fieldErrors[field] = message;
      });
      return new ApiError(
        parseResult.data.message || parseResult.data.error,
        status,
        data,
        Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined
      );
    }

    // Fallback for non-standard errors
    return new ApiError(
      typeof data === 'object' && data !== null && 'error' in data
        ? String(data.error)
        : `HTTP error! status: ${status}`,
      status,
      data
    );
  }
}

/**
 * Fetch and validate API response with Zod schema
 * Throws ApiError on HTTP errors or validation failures
 *
 * @example
 * ```typescript
 * const response = await fetchValidated(
 *   'https://api.example.com/users',
 *   userResponseSchema,
 *   { method: 'GET' }
 * );
 * ```
 */

let refreshPromise: Promise<boolean> | null = null;

export async function fetchValidated<T>(
  url: string,
  responseSchema: ZodSchema<T>,
  init?: RequestInit,
  retryAuth = true
): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (
      response.status === 401 &&
      retryAuth &&
      !url.includes('/api/refresh') &&
      !url.includes('/api/login')
    ) {
      if (!refreshPromise) {
        refreshPromise = fetch(`${API_BASE}/api/refresh`, {
          method: 'POST',
          credentials: 'include',
        })
          .then((res) => res.ok)
          .catch(() => false)
          .finally(() => {
            refreshPromise = null;
          });
      }

      const refreshed = await refreshPromise;
      if (refreshed) {
        return fetchValidated(url, responseSchema, init, false);
      }
    }

    throw ApiError.fromResponse(response.status, data);
  }

  // Validate response against schema
  const parseResult = responseSchema.safeParse(data);
  if (!parseResult.success) {
    throw new Error(`Invalid response schema: ${parseResult.error.message}`);
  }

  return parseResult.data;
}
