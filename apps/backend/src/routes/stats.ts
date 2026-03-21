import type { JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';

import { StatsService } from '../services/game/stats.js';
import { getAvatarUrl } from './avatar.js';

export async function registerStatsRoutes(fastify: FastifyInstance) {
  const statsService = new StatsService(fastify.prisma);

  // --------------------------------------------------------------------------
  // GET /api/stats/me
  // Get current user's statistics
  // --------------------------------------------------------------------------
  fastify.get('/api/stats/me', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const user = request.user as JwtPayload;
    const stats = await statsService.getOrCreatePlayerStats(user.id);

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

    const userExists = await fastify.prisma.users.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!userExists) {
      return reply.code(404).send({ statusCode: 404, error: 'User not found' });
    }

    const stats = await statsService.getOrCreatePlayerStats(userId);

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
      const history = await statsService.getMatchHistory(user.id, limit);

      return reply.send({
        statusCode: 200,
        data: { history },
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

      const limit = Math.min(parseInt(request.query.limit || '10', 10), 100);
      const history = await statsService.getMatchHistory(userId, limit);

      return reply.send({
        statusCode: 200,
        data: { history },
      });
    }
  );

  // --------------------------------------------------------------------------
  // GET /api/stats/friends
  // Get friends leaderboard: current user + accepted friends, sorted by winRate
  // --------------------------------------------------------------------------
  fastify.get(
    '/api/stats/friends',
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const user = request.user as JwtPayload;

      const friendships = await fastify.prisma.friendships.findMany({
        where: {
          OR: [{ requesterId: user.id }, { addresseeId: user.id }],
          status: 'accepted',
        },
        select: { requesterId: true, addresseeId: true },
      });

      const friendIds = friendships.map((f) =>
        f.requesterId === user.id ? f.addresseeId : f.requesterId
      );

      const usersWithStats = await fastify.prisma.users.findMany({
        where: { id: { in: [user.id, ...friendIds] } },
        select: {
          id: true,
          username: true,
          avatar: true,
          PlayerStats: { select: { gamesPlayed: true, gamesWon: true } },
        },
      });

      const entries = usersWithStats
        .map((u) => {
          const played = u.PlayerStats?.gamesPlayed ?? 0;
          const won = u.PlayerStats?.gamesWon ?? 0;
          return {
            userId: u.id,
            username: u.username,
            avatarUrl: getAvatarUrl(u.avatar),
            gamesPlayed: played,
            gamesWon: won,
            winRate: played > 0 ? (won / played) * 100 : 0,
          };
        })
        .sort((a, b) => b.winRate - a.winRate);

      return reply.send({ statusCode: 200, data: entries });
    }
  );
}
