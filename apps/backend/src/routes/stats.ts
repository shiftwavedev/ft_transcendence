import type { JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';

import { StatsService } from '../services/game/stats.js';

export async function registerStatsRoutes(fastify: FastifyInstance) {
  const statsService = new StatsService(fastify.betterSqlite3);

  // --------------------------------------------------------------------------
  // GET /api/stats/me
  // Get current user's statistics
  // --------------------------------------------------------------------------
  fastify.get('/api/stats/me', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const user = request.user as JwtPayload;

    const stats = statsService.getOrCreatePlayerStats(user.id);

    return reply.send({
      statusCode: 200,
      data: {
        ...stats,
        winRate: stats.gamesPlayed > 0 ? (stats.gamesWon / stats.gamesPlayed) * 100 : 0,
      },
    });
  });

  // --------------------------------------------------------------------------
  // GET /api/stats/user/:userId
  // Get another user's statistics (public profile)
  // --------------------------------------------------------------------------
  fastify.get<{ Params: { userId: string } }>('/api/stats/user/:userId', async (request, reply) => {
    const userId = parseInt(request.params.userId, 10);
    if (isNaN(userId) || userId <= 0) {
      return reply.code(400).send({ statusCode: 400, error: 'Invalid user ID' });
    }

    const userExists = fastify.betterSqlite3
      .prepare('SELECT id FROM Users WHERE id = ?')
      .get(userId);

    if (!userExists) {
      return reply.code(404).send({ statusCode: 404, error: 'User not found' });
    }

    const stats = statsService.getOrCreatePlayerStats(userId);

    return reply.send({
      statusCode: 200,
      data: {
        ...stats,
        winRate: stats.gamesPlayed > 0 ? (stats.gamesWon / stats.gamesPlayed) * 100 : 0,
      },
    });
  });

  // --------------------------------------------------------------------------
  // GET /api/stats/history/me
  // Get current user's match history
  // --------------------------------------------------------------------------
  fastify.get<{ Querystring: { limit?: string } }>(
    '/api/stats/history/me',
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const user = request.user as JwtPayload;
      const limit = request.query.limit ? parseInt(request.query.limit, 10) : 10;
      const history = statsService.getMatchHistory(user.id, limit);

      return reply.send({
        statusCode: 200,
        data: {
          history,
        },
      });
    }
  );

  // --------------------------------------------------------------------------
  // GET /api/stats/history/user/:userId
  // Get another user's match history (public)
  // --------------------------------------------------------------------------
  fastify.get<{ Params: { userId: string }; Querystring: { limit?: string } }>(
    '/api/stats/history/user/:userId',
    async (request, reply) => {
      const userId = parseInt(request.params.userId, 10);
      if (isNaN(userId) || userId <= 0) {
        return reply.code(400).send({ statusCode: 400, error: 'Invalid user ID' });
      }

      const limits = Math.min(parseInt(request.query.limit || '10', 10), 100);

      const history = statsService.getMatchHistory(userId, limits);

      return reply.send({
        statusCode: 200,
        data: {
          history,
        },
      });
    }
  );
}
