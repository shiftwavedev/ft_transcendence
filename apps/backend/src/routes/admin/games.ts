import type { FastifyInstance } from 'fastify';

import { DEFAULT_PAGINATION_LIMIT } from '../../constants/admin.js';

export async function registerAdminGamesRoutes(fastify: FastifyInstance): Promise<void> {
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
}
