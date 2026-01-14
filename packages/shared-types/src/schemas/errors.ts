import { z } from 'zod';

/**
 * Standard error response schema
 * Used across all API endpoints for consistent error handling
 */
export const errorResponseSchema = z.object({
  statusCode: z.number().int().min(400).max(599),
  error: z.string(),
  message: z.string().optional(),
  details: z
    .array(
      z.object({
        field: z.string(),
        message: z.string(),
      })
    )
    .optional(),
  timestamp: z.number().optional(),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;

/**
 * Common HTTP error codes
 */
export const HttpStatusCode = {
  // Client Errors (4xx)
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,

  // Server Errors (5xx)
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

/**
 * Standard error messages
 */
export const ErrorMessage = {
  // Auth errors
  INVALID_CREDENTIALS: 'Invalid username or password',
  UNAUTHORIZED: 'Unauthorized',
  TOKEN_EXPIRED: 'Token has expired',
  CSRF_TOKEN_MISSING: 'CSRF token is missing',
  CSRF_TOKEN_INVALID: 'CSRF token is invalid',

  // Validation errors
  VALIDATION_ERROR: 'Validation error',
  MISSING_REQUIRED_FIELD: 'Missing required field',

  // Resource errors
  NOT_FOUND: 'Resource not found',
  ALREADY_EXISTS: 'Resource already exists',
  CONFLICT: 'Conflict with existing resource',

  // Server errors
  INTERNAL_ERROR: 'Internal server error',
  SERVICE_UNAVAILABLE: 'Service temporarily unavailable',

  // Generic
  UNKNOWN_ERROR: 'An unknown error occurred',
} as const;

/**
 * Helper to create standardized error responses
 */
export function createErrorResponse(
  statusCode: number,
  error: string,
  message?: string,
  details?: Array<{ field: string; message: string }>
): ErrorResponse {
  return {
    statusCode,
    error,
    message,
    details,
    timestamp: Date.now(),
  };
}
