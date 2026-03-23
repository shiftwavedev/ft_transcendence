import type { FastifyInstance } from 'fastify';

import { getUserId } from '../utils/auth.js';
import { parsePositiveInt } from '../utils/params.js';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { checkAndUnlock } from '../services/achievements.js';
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
      const currentUserId = getUserId(request);
      const { userId: addresseeId } = request.body;

      // Vérifications
      if (currentUserId === addresseeId) {
        return reply
          .code(400)
          .send({ statusCode: 400, error: 'Cannot send friend request to yourself' });
      }

      // Vérifier si l'utilisateur existe
      const targetUser = await fastify.prisma.users.findUnique({
        where: { id: addresseeId },
        select: { id: true },
      });

      if (!targetUser) {
        return reply.code(404).send({ statusCode: 404, error: 'User not found' });
      }

      // Vérifier si une relation existe déjà
      const existingFriendship = await fastify.prisma.friendships.findFirst({
        where: {
          OR: [
            { requesterId: currentUserId, addresseeId },
            { requesterId: addresseeId, addresseeId: currentUserId },
          ],
        },
      });

      if (existingFriendship) {
        return reply
          .code(400)
          .send({ statusCode: 400, error: 'Friendship already exists or pending' });
      }

      // Créer la demande
      await fastify.prisma.friendships.create({
        data: {
          requesterId: currentUserId,
          addresseeId,
          status: 'pending',
          createdAtMs: Date.now(),
        },
      });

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
      const currentUserId = getUserId(request);
      const { requesterId, accept } = request.body;

      const newStatus = accept ? 'accepted' : 'rejected';

      const result = await fastify.prisma.friendships.updateMany({
        where: {
          requesterId,
          addresseeId: currentUserId,
          status: 'pending',
        },
        data: {
          status: newStatus,
          updatedAtMs: Date.now(),
        },
      });

      if (result.count === 0) {
        return reply.code(404).send({ statusCode: 404, error: 'Friend request not found' });
      }

      if (accept) {
        await checkAndUnlock(currentUserId, fastify.prisma);
        await checkAndUnlock(requesterId, fastify.prisma);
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
      const currentUserId = getUserId(request);
      const friendId = parsePositiveInt(request.params.userId);
      if (friendId === null) {
        return reply.code(400).send({ statusCode: 400, error: 'Invalid user ID' });
      }

      await fastify.prisma.friendships.deleteMany({
        where: {
          OR: [
            { requesterId: currentUserId, addresseeId: friendId },
            { requesterId: friendId, addresseeId: currentUserId },
          ],
        },
      });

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
      const currentUserId = getUserId(request);

      const friendships = await fastify.prisma.friendships.findMany({
        where: {
          OR: [{ requesterId: currentUserId }, { addresseeId: currentUserId }],
          status: 'accepted',
        },
        include: {
          requester: {
            select: {
              id: true,
              username: true,
              firstname: true,
              lastname: true,
              avatar: true,
              lastSeenAtMs: true,
            },
          },
          addressee: {
            select: {
              id: true,
              username: true,
              firstname: true,
              lastname: true,
              avatar: true,
              lastSeenAtMs: true,
            },
          },
        },
      });

      const friends = friendships.map((friendship) => {
        // Determine which user is the friend (not the current user)
        const friend =
          friendship.requesterId === currentUserId ? friendship.addressee : friendship.requester;
        return {
          id: friend.id,
          username: friend.username,
          firstname: friend.firstname,
          lastname: friend.lastname,
          avatar: friend.avatar,
          lastSeenAtMs: friend.lastSeenAtMs,
        };
      });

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
      const targetUserId = parsePositiveInt(request.params.userId);
      if (targetUserId === null) {
        return reply.code(400).send({ statusCode: 400, error: 'Invalid user ID' });
      }

      // Check if target user exists
      const targetUser = await fastify.prisma.users.findUnique({
        where: { id: targetUserId },
        select: { id: true },
      });

      if (!targetUser) {
        return reply.code(404).send({ statusCode: 404, error: 'User not found' });
      }

      const friendships = await fastify.prisma.friendships.findMany({
        where: {
          OR: [{ requesterId: targetUserId }, { addresseeId: targetUserId }],
          status: 'accepted',
        },
        include: {
          requester: {
            select: {
              id: true,
              username: true,
              firstname: true,
              lastname: true,
              avatar: true,
              lastSeenAtMs: true,
            },
          },
          addressee: {
            select: {
              id: true,
              username: true,
              firstname: true,
              lastname: true,
              avatar: true,
              lastSeenAtMs: true,
            },
          },
        },
      });

      const friends = friendships.map((friendship) => {
        // Determine which user is the friend (not the target user)
        const friend =
          friendship.requesterId === targetUserId ? friendship.addressee : friendship.requester;
        return {
          id: friend.id,
          username: friend.username,
          firstname: friend.firstname,
          lastname: friend.lastname,
          avatar: friend.avatar,
          lastSeenAtMs: friend.lastSeenAtMs,
        };
      });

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
      const currentUserId = getUserId(request);

      const pendingRequests = await fastify.prisma.friendships.findMany({
        where: {
          addresseeId: currentUserId,
          status: 'pending',
        },
        select: {
          createdAtMs: true,
          requester: {
            select: {
              id: true,
              username: true,
              firstname: true,
              lastname: true,
              avatar: true,
            },
          },
        },
      });

      const pending = pendingRequests.map((request) => ({
        id: request.requester.id,
        username: request.requester.username,
        firstname: request.requester.firstname,
        lastname: request.requester.lastname,
        avatar: request.requester.avatar,
        createdAtMs: request.createdAtMs,
      }));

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
