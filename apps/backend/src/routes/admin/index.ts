import type { FastifyInstance } from 'fastify';

import { registerAdminGamesRoutes } from './games.js';
import { registerAdminStatsRoutes } from './stats.js';
import { registerAdminUsersRoutes } from './users.js';

/**
 * @brief Registers admin-only routes
 *
 * All routes require authentication + admin role.
 * Guard: fastify.authenticateAdmin
 *
 * @param fastify - Fastify instance
 */
export async function registerAdminRoutes(fastify: FastifyInstance): Promise<void> {
  await fastify.register(registerAdminStatsRoutes);
  await fastify.register(registerAdminUsersRoutes);
  await fastify.register(registerAdminGamesRoutes);
}
