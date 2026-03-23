import type { JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';

import {
  DEFAULT_PAGINATION_LIMIT,
  DEFAULT_STATS_DAYS,
  MAX_STATS_LOOKBACK_DAYS,
  TOP_PLAYERS_LIMIT,
} from '../constants/admin.js';
import { parsePositiveInt } from '../utils/params.js';

import { getAvatarUrl } from './avatar.js';

/**
 * @brief Registers admin-only analytics routes
 *
 * All routes require authentication + admin role.
 * Guard: fastify.authenticateAdmin
 *
 * @param fastify - Fastify instance
 */
export async function registerAdminRoutes(fastify: FastifyInstance): Promise<void> {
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
      // We derive registration date from the earliest RefreshSession per user
      // as Users table has no createdAtMs. We use UserConsents.consentDate as proxy.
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

  // ─────────────────────────────────────────────────────────────────────────
  // GET /api/admin/games?limit=20&offset=0
  // Paginated list of all games with details
  // ─────────────────────────────────────────────────────────────────────────
  fastify.get<{ Querystring: { limit?: string; offset?: string } }>(
    '/api/admin/games',
    { onRequest: [fastify.authenticateAdmin] },
    async (request, reply) => {
      const limit = Math.min(
        parseInt(request.query.limit ?? String(DEFAULT_PAGINATION_LIMIT), 10) ||
          DEFAULT_PAGINATION_LIMIT,
        100
      );
      const offset = parseInt(request.query.offset ?? '0', 10) || 0;

      const [games, total] = await Promise.all([
        fastify.prisma.games.findMany({
          orderBy: { createdAtMs: 'desc' },
          take: limit,
          skip: offset,
          include: {
            players: {
              include: { user: { select: { id: true, username: true } } },
            },
            winner: { select: { username: true } },
          },
        }),
        fastify.prisma.games.count(),
      ]);

      const data = games.map((g) => ({
        id: g.id,
        roomName: g.roomName,
        mode: g.mode,
        status: g.status,
        visibility: g.visibility,
        createdAtMs: g.createdAtMs,
        startedAtMs: g.startedAtMs ?? null,
        endedAtMs: g.endedAtMs ?? null,
        players: g.players.map((p) => ({
          userId: p.userId,
          username: p.user.username,
          symbol: p.symbol,
        })),
        winnerUsername: g.winner?.username ?? null,
      }));

      return reply.send({ statusCode: 200, data, total });
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // GET /api/admin/users?limit=20&offset=0
  // Paginated list of all users with role and stats
  // ─────────────────────────────────────────────────────────────────────────
  fastify.get<{ Querystring: { limit?: string; offset?: string } }>(
    '/api/admin/users',
    { onRequest: [fastify.authenticateAdmin] },
    async (request, reply) => {
      const limit = Math.min(
        parseInt(request.query.limit ?? String(DEFAULT_PAGINATION_LIMIT), 10) ||
          DEFAULT_PAGINATION_LIMIT,
        100
      );
      const offset = parseInt(request.query.offset ?? '0', 10) || 0;

      const [users, total] = await Promise.all([
        fastify.prisma.users.findMany({
          orderBy: { id: 'asc' },
          take: limit,
          skip: offset,
          select: {
            id: true,
            username: true,
            email: true,
            firstname: true,
            lastname: true,
            role: true,
            avatar: true,
            PlayerStats: { select: { gamesPlayed: true } },
          },
        }),
        fastify.prisma.users.count(),
      ]);

      const data = users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        firstname: u.firstname,
        lastname: u.lastname,
        role: u.role,
        avatarUrl: getAvatarUrl(u.avatar),
        gamesPlayed: u.PlayerStats?.gamesPlayed ?? 0,
      }));

      return reply.send({ statusCode: 200, data, total });
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // PUT /api/admin/users/:userId/role
  // Promote or demote a user role
  // Body: { role: 'user' | 'admin' }
  // ─────────────────────────────────────────────────────────────────────────
  fastify.put<{ Params: { userId: string }; Body: { role: string } }>(
    '/api/admin/users/:userId/role',
    { onRequest: [fastify.authenticateAdmin] },
    async (request, reply) => {
      const targetId = parsePositiveInt(request.params.userId);
      const currentUser = request.user as JwtPayload;

      if (targetId === null) {
        return reply.code(400).send({ statusCode: 400, error: 'Invalid user ID' });
      }
      if (targetId === currentUser.id) {
        return reply.code(400).send({ statusCode: 400, error: 'Cannot change your own role' });
      }

      const newRole = request.body.role;
      if (newRole !== 'user' && newRole !== 'admin') {
        return reply.code(400).send({ statusCode: 400, error: 'Role must be "user" or "admin"' });
      }

      const updated = await fastify.prisma.users.update({
        where: { id: targetId },
        data: { role: newRole },
        select: { id: true, username: true, role: true },
      });

      return reply.send({ statusCode: 200, data: updated });
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // PUT /api/admin/users/:userId
  // Edit user fields: username, email, firstname, lastname, role
  // ─────────────────────────────────────────────────────────────────────────
  fastify.put<{
    Params: { userId: string };
    Body: {
      username?: string;
      email?: string;
      firstname?: string;
      lastname?: string;
      role?: string;
    };
  }>(
    '/api/admin/users/:userId',
    { onRequest: [fastify.authenticateAdmin] },
    async (request, reply) => {
      const targetId = parsePositiveInt(request.params.userId);
      const currentUser = request.user as JwtPayload;

      if (targetId === null) {
        return reply.code(400).send({ statusCode: 400, error: 'Invalid user ID' });
      }

      const { username, email, firstname, lastname, role } = request.body;

      if (role && role !== 'user' && role !== 'admin') {
        return reply.code(400).send({ statusCode: 400, error: 'Role must be "user" or "admin"' });
      }
      if (role && targetId === currentUser.id) {
        return reply.code(400).send({ statusCode: 400, error: 'Cannot change your own role' });
      }

      const existing = await fastify.prisma.users.findUnique({ where: { id: targetId } });
      if (!existing) {
        return reply.code(404).send({ statusCode: 404, error: 'User not found' });
      }

      // Check username/email uniqueness if changed
      if (username && username !== existing.username) {
        const conflict = await fastify.prisma.users.findUnique({ where: { username } });
        if (conflict) {
          return reply.code(409).send({ statusCode: 409, error: 'Username already taken' });
        }
      }
      if (email && email !== existing.email) {
        const conflict = await fastify.prisma.users.findUnique({ where: { email } });
        if (conflict) {
          return reply.code(409).send({ statusCode: 409, error: 'Email already taken' });
        }
      }

      const updated = await fastify.prisma.users.update({
        where: { id: targetId },
        data: {
          ...(username && { username }),
          ...(email && { email }),
          ...(firstname && { firstname }),
          ...(lastname && { lastname }),
          ...(role && { role }),
        },
        select: {
          id: true,
          username: true,
          email: true,
          firstname: true,
          lastname: true,
          role: true,
        },
      });

      return reply.send({ statusCode: 200, data: updated });
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // DELETE /api/admin/users/:userId
  // Delete a user account (cannot delete yourself)
  // ─────────────────────────────────────────────────────────────────────────
  fastify.delete<{ Params: { userId: string } }>(
    '/api/admin/users/:userId',
    { onRequest: [fastify.authenticateAdmin] },
    async (request, reply) => {
      const targetId = parsePositiveInt(request.params.userId);
      const currentUser = request.user as JwtPayload;

      if (targetId === null) {
        return reply.code(400).send({ statusCode: 400, error: 'Invalid user ID' });
      }
      if (targetId === currentUser.id) {
        return reply.code(400).send({ statusCode: 400, error: 'Cannot delete your own account' });
      }

      const existing = await fastify.prisma.users.findUnique({ where: { id: targetId } });
      if (!existing) {
        return reply.code(404).send({ statusCode: 404, error: 'User not found' });
      }

      await fastify.prisma.users.delete({ where: { id: targetId } });

      return reply.send({ statusCode: 200, message: 'User deleted successfully' });
    }
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper: build a date → count map for the last N days from an array of ms timestamps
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
