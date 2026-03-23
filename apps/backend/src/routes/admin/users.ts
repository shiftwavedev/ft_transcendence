import type { JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';

import { DEFAULT_PAGINATION_LIMIT } from '../../constants/admin.js';
import { parsePositiveInt } from '../../utils/params.js';

import { getAvatarUrl } from '../avatar.js';

export async function registerAdminUsersRoutes(fastify: FastifyInstance): Promise<void> {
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
