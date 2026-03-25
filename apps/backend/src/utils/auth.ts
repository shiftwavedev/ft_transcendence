import type { JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyRequest } from 'fastify';

/**
 * @brief Extracts the authenticated user's ID from the request
 * @param request - Fastify request with authenticated user
 * @returns The authenticated user's ID
 */
export function getUserId(request: FastifyRequest): number {
  return (request.user as JwtPayload).id;
}
