import type { JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { getAvatarUrl } from './avatar.js';

const successResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
});

const errorResponseSchema = z.object({
  statusCode: z.number(),
  error: z.string(),
});

export async function registerFriendsRoutes(fastify: FastifyInstance): Promise<void> {
  // POST /api/friends/request - Envoyer une demande d'ami
  fastify.withTypeProvider<ZodTypeProvider>().post(
    '/api/friends/request',
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: z.object({ userId: z.number() }),
        response: {
          200: successResponseSchema,
          400: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const currentUserId = (request.user as JwtPayload).id;
      const { userId: addresseeId } = request.body;

      // Vérifications
      if (currentUserId === addresseeId) {
        return reply
          .code(400)
          .send({ statusCode: 400, error: 'Cannot send friend request to yourself' });
      }

      // Vérifier si l'utilisateur existe
      const targetUser = fastify.betterSqlite3
        .prepare('SELECT id FROM Users WHERE id = ?')
        .get(addresseeId);

      if (!targetUser) {
        return reply.code(404).send({ statusCode: 404, error: 'User not found' });
      }

      // Vérifier si une relation existe déjà
      const existingFriendship = fastify.betterSqlite3
        .prepare(
          'SELECT * FROM Friendships WHERE (requesterId = ? AND addresseeId = ?) OR (requesterId = ? AND addresseeId = ?)'
        )
        .get(currentUserId, addresseeId, addresseeId, currentUserId);

      if (existingFriendship) {
        return reply
          .code(400)
          .send({ statusCode: 400, error: 'Friendship already exists or pending' });
      }

      // Créer la demande
      fastify.betterSqlite3
        .prepare(
          'INSERT INTO Friendships (requesterId, addresseeId, status, createdAtMs) VALUES (?, ?, ?, ?)'
        )
        .run(currentUserId, addresseeId, 'pending', Date.now());

      return reply.send({ statusCode: 200, message: 'Friend request sent' });
    }
  );

  // PUT /api/friends/respond - Accepter ou refuser une demande
  fastify.withTypeProvider<ZodTypeProvider>().put(
    '/api/friends/respond',
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: z.object({
          requesterId: z.number(),
          accept: z.boolean(),
        }),
      },
    },
    async (request, reply) => {
      const currentUserId = (request.user as JwtPayload).id;
      const { requesterId, accept } = request.body;

      const newStatus = accept ? 'accepted' : 'rejected';

      const result = fastify.betterSqlite3
        .prepare(
          'UPDATE Friendships SET status = ?, updatedAtMs = ? WHERE requesterId = ? AND addresseeId = ? AND status = ?'
        )
        .run(newStatus, Date.now(), requesterId, currentUserId, 'pending');

      if (result.changes === 0) {
        return reply.code(404).send({ statusCode: 404, error: 'Friend request not found' });
      }

      return reply.send({
        statusCode: 200,
        message: accept ? 'Friend request accepted' : 'Friend request rejected',
      });
    }
  );

  // DELETE /api/friends/:userId - Supprimer un ami
  fastify.withTypeProvider<ZodTypeProvider>().delete<{ Params: { userId: string } }>(
    '/api/friends/:userId',
    {
      onRequest: [fastify.authenticate],
    },
    async (request, reply) => {
      const currentUserId = (request.user as JwtPayload).id;
      const friendId = parseInt(request.params.userId);

      fastify.betterSqlite3
        .prepare(
          'DELETE FROM Friendships WHERE (requesterId = ? AND addresseeId = ?) OR (requesterId = ? AND addresseeId = ?)'
        )
        .run(currentUserId, friendId, friendId, currentUserId);

      return reply.send({ statusCode: 200, message: 'Friend removed' });
    }
  );

  // GET /api/friends - Liste des amis de l'utilisateur connecté
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/friends',
    {
      onRequest: [fastify.authenticate],
    },
    async (request, reply) => {
      const currentUserId = (request.user as JwtPayload).id;

      const friends = fastify.betterSqlite3
        .prepare(
          `
          SELECT u.id, u.username, u.firstname, u.lastname, u.avatar
          FROM Users u
          INNER JOIN Friendships f ON (
            (f.requesterId = u.id AND f.addresseeId = ?) OR
            (f.addresseeId = u.id AND f.requesterId = ?)
          )
          WHERE f.status = 'accepted' AND u.id != ?
        `
        )
        .all(currentUserId, currentUserId, currentUserId) as Array<{
        id: number;
        username: string;
        firstname: string;
        lastname: string;
        avatar: string | null;
      }>;

      return reply.send({
        statusCode: 200,
        message: 'Friends list',
        data: {
          friendslist: friends.map((f) => ({
            ...f,
            avatarUrl: getAvatarUrl(f.avatar),
            email: '', // We don't expose email of friends for privacy/minimal info
          })),
        },
      });
    }
  );

  // GET /api/friends/user/:userId - Liste des amis d'un utilisateur spécifique (public)
  fastify.withTypeProvider<ZodTypeProvider>().get<{ Params: { userId: string } }>(
    '/api/friends/user/:userId',
    {
      onRequest: [fastify.authenticate],
    },
    async (request, reply) => {
      const targetUserId = parseInt(request.params.userId);

      // Vérifier si l'utilisateur existe
      const targetUser = fastify.betterSqlite3
        .prepare('SELECT id FROM Users WHERE id = ?')
        .get(targetUserId);

      if (!targetUser) {
        return reply.code(404).send({ statusCode: 404, error: 'User not found' });
      }

      const friends = fastify.betterSqlite3
        .prepare(
          `
          SELECT u.id, u.username, u.firstname, u.lastname, u.avatar
          FROM Users u
          INNER JOIN Friendships f ON (
            (f.requesterId = u.id AND f.addresseeId = ?) OR
            (f.addresseeId = u.id AND f.requesterId = ?)
          )
          WHERE f.status = 'accepted' AND u.id != ?
        `
        )
        .all(targetUserId, targetUserId, targetUserId) as Array<{
        id: number;
        username: string;
        firstname: string;
        lastname: string;
        avatar: string | null;
      }>;

      return reply.send({
        statusCode: 200,
        message: 'Friends list',
        data: {
          friendslist: friends.map((f) => ({
            ...f,
            avatarUrl: getAvatarUrl(f.avatar),
            email: '',
          })),
        },
      });
    }
  );

  // GET /api/friends/pending - Demandes en attente
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/friends/pending',
    {
      onRequest: [fastify.authenticate],
    },
    async (request, reply) => {
      const currentUserId = (request.user as JwtPayload).id;

      const pending = fastify.betterSqlite3
        .prepare(
          `
          SELECT u.id, u.username, u.firstname, u.lastname, u.avatar, f.createdAtMs
          FROM Users u
          INNER JOIN Friendships f ON f.requesterId = u.id
          WHERE f.addresseeId = ? AND f.status = 'pending'
        `
        )
        .all(currentUserId) as Array<{
        id: number;
        username: string;
        firstname: string;
        lastname: string;
        avatar: string | null;
        createdAtMs: number;
      }>;

      return reply.send({
        statusCode: 200,
        message: 'Pending requests',
        data: {
          friendslist: pending.map((f) => ({
            ...f,
            avatarUrl: getAvatarUrl(f.avatar),
            email: '',
          })),
        },
      });
    }
  );
}
