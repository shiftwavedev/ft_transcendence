import type { FastifyInstance } from 'fastify';

import {
  DEFAULT_STATS_DAYS,
  MAX_STATS_LOOKBACK_DAYS,
  TOP_PLAYERS_LIMIT,
} from '../../constants/admin.js';

import { getAvatarUrl } from '../avatar.js';

export async function registerAdminStatsRoutes(fastify: FastifyInstance): Promise<void> {
  // ─────────────────────────────────────────────────────────────────────────
  // GET /api/admin/stats/overview
  // Global KPIs: total users, games, active sessions, messages
  // ─────────────────────────────────────────────────────────────────────────
  fastify.get(
    '/api/admin/stats/overview',
    { onRequest: [fastify.authenticateAdmin] },
    async (_request, reply) => {
      const [totalUsers, totalGames, finishedGames, activeGames, totalMessages, activeSessions] =
        await Promise.all([
          fastify.prisma.users.count(),
          fastify.prisma.games.count(),
          fastify.prisma.games.count({ where: { status: 'finished' } }),
          fastify.prisma.games.count({ where: { status: 'playing' } }),
          fastify.prisma.messages.count(),
          fastify.prisma.refreshSessions.count({
            where: { revokedAtMs: null, expiresAtMs: { gt: Date.now() } },
          }),
        ]);

      return reply.send({
        statusCode: 200,
        data: {
          totalUsers,
          totalGames,
          finishedGames,
          activeGames,
          totalMessages,
          activeSessions,
        },
      });
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // GET /api/admin/stats/games-over-time?days=30
  // Daily game creation count for the last N days
  // ─────────────────────────────────────────────────────────────────────────
  fastify.get<{ Querystring: { days?: string } }>(
    '/api/admin/stats/games-over-time',
    { onRequest: [fastify.authenticateAdmin] },
    async (request, reply) => {
      const days = Math.min(
        parseInt(request.query.days ?? String(DEFAULT_STATS_DAYS), 10) || DEFAULT_STATS_DAYS,
        MAX_STATS_LOOKBACK_DAYS
      );
      const fromMs = Date.now() - days * 24 * 60 * 60 * 1000;

      const games = await fastify.prisma.games.findMany({
        where: { createdAtMs: { gte: fromMs } },
        select: { createdAtMs: true },
        orderBy: { createdAtMs: 'asc' },
      });

      const counts = buildLastNDaysCounts(
        games.map((g) => g.createdAtMs),
        days
      );

      return reply.send({ statusCode: 200, data: counts });
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // GET /api/admin/stats/registrations-over-time?days=30
  // Daily user registration count for the last N days
  // ─────────────────────────────────────────────────────────────────────────
  fastify.get<{ Querystring: { days?: string } }>(
    '/api/admin/stats/registrations-over-time',
    { onRequest: [fastify.authenticateAdmin] },
    async (request, reply) => {
      // We derive registration date from UserConsents.consentDate as proxy
      // since the Users table has no createdAtMs.
      const days = Math.min(
        parseInt(request.query.days ?? String(DEFAULT_STATS_DAYS), 10) || DEFAULT_STATS_DAYS,
        MAX_STATS_LOOKBACK_DAYS
      );
      const fromMs = Date.now() - days * 24 * 60 * 60 * 1000;

      const consents = await fastify.prisma.userConsents.findMany({
        where: { consentDate: { gte: fromMs } },
        select: { consentDate: true },
        orderBy: { consentDate: 'asc' },
      });

      const counts = buildLastNDaysCounts(
        consents.map((c) => c.consentDate),
        days
      );
      return reply.send({ statusCode: 200, data: counts });
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // GET /api/admin/stats/mode-distribution
  // Breakdown of games by mode ('1v1', '1v1v1')
  // ─────────────────────────────────────────────────────────────────────────
  fastify.get(
    '/api/admin/stats/mode-distribution',
    { onRequest: [fastify.authenticateAdmin] },
    async (_request, reply) => {
      const groups = await fastify.prisma.games.groupBy({
        by: ['mode'],
        _count: { id: true },
      });

      const data = groups.map((g) => ({ mode: g.mode, count: g._count.id }));
      return reply.send({ statusCode: 200, data });
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // GET /api/admin/stats/top-players?limit=10
  // Leaderboard: top players by win rate (min 1 game played)
  // ─────────────────────────────────────────────────────────────────────────
  fastify.get<{ Querystring: { limit?: string } }>(
    '/api/admin/stats/top-players',
    { onRequest: [fastify.authenticateAdmin] },
    async (request, reply) => {
      const limit = Math.min(
        parseInt(request.query.limit ?? String(TOP_PLAYERS_LIMIT), 10) || TOP_PLAYERS_LIMIT,
        50
      );

      const stats = await fastify.prisma.playerStats.findMany({
        where: { gamesPlayed: { gt: 0 } },
        orderBy: { gamesWon: 'desc' },
        take: limit,
        include: {
          user: { select: { id: true, username: true, avatar: true } },
        },
      });

      const data = stats.map((s) => ({
        userId: s.userId,
        username: s.user.username,
        avatarUrl: getAvatarUrl(s.user.avatar),
        gamesPlayed: s.gamesPlayed,
        gamesWon: s.gamesWon,
        winRate: s.gamesPlayed > 0 ? Math.round((s.gamesWon / s.gamesPlayed) * 100) : 0,
      }));

      return reply.send({ statusCode: 200, data });
    }
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper: build a date → count map for the last N days from an array of ms timestamps
// @param timestamps - Array of Unix ms timestamps to bucket
// @param days       - Number of days to look back (window size)
// ─────────────────────────────────────────────────────────────────────────────
function buildLastNDaysCounts(
  timestamps: number[],
  days: number
): Array<{ date: string; count: number }> {
  const now = new Date();
  const result: Array<{ date: string; count: number }> = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    result.push({ date: d.toISOString().slice(0, 10), count: 0 });
  }

  for (const ts of timestamps) {
    const dateStr = new Date(ts).toISOString().slice(0, 10);
    const entry = result.find((r) => r.date === dateStr);
    if (entry) entry.count++;
  }

  return result;
}
