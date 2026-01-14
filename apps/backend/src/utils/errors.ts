import { createErrorResponse } from '@ft-transcendence/shared-types';
import type { FastifyReply } from 'fastify';

/**
 * Send standardized error response
 */
export function sendError(
  reply: FastifyReply,
  statusCode: number,
  error: string,
  message?: string,
  details?: Array<{ field: string; message: string }>
) {
  return reply.code(statusCode).send(createErrorResponse(statusCode, error, message, details));
}
