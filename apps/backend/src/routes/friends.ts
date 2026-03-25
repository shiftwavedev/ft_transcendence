import type { FastifyInstance } from 'fastify';

import { getUserId } from '../utils/auth.js';
import { parsePositiveInt } from '../utils/params.js';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { checkAndUnlock } from '../services/achievements.js';
import { getAvatarUrl } from './avatar.js';

interface FriendEntry {
  id: number;
  username: string;
  firstname: string | null;
  lastname: string | null;
  avatar: string | null;
  lastSeenAtMs: number | null;
}

interface FriendshipRecord {
  requesterId: number;
  requester: FriendEntry;
  addressee: FriendEntry;
}

/**
 * Returns the friend's profile from the viewpoint of `viewpointUserId`.
 * A friendship record is bidirectional; the "friend" is whichever side is NOT the caller.
 */
function mapFriendship(friendship: FriendshipRecord, viewpointUserId: number): FriendEntry {
  return friendship.requesterId === viewpointUserId ? friendship.addressee : friendship.requester;
}

const successResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
});

const errorResponseSchema = z.object({
  statusCode: z.number(),
  error: z.string(),
});

export async function registerFriendsRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * Sends a friend request to another user.
   * @body userId
   */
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

  /**
   * Accepts or rejects an incoming friend request.
   * @body requesterId
   * @body accept - true to accept, false to reject
   */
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

      if (accept) {
        const result = await fastify.prisma.friendships.updateMany({
          where: {
            requesterId,
            addresseeId: currentUserId,
            status: 'pending',
          },
          data: {
            status: 'accepted',
            updatedAtMs: Date.now(),
          },
        });

        if (result.count === 0) {
          return reply.code(404).send({ statusCode: 404, error: 'Friend request not found' });
        }

        await checkAndUnlock(currentUserId, fastify.prisma);
        await checkAndUnlock(requesterId, fastify.prisma);
      } else {
        const result = await fastify.prisma.friendships.deleteMany({
          where: {
            requesterId,
            addresseeId: currentUserId,
            status: 'pending',
          },
        });

        if (result.count === 0) {
          return reply.code(404).send({ statusCode: 404, error: 'Friend request not found' });
        }
      }

      return reply.send({
        statusCode: 200,
        message: accept ? 'Friend request accepted' : 'Friend request rejected',
      });
    }
  );

  /** Removes an existing friendship. @params userId */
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

  /** Returns the authenticated user's accepted friends list. */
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

      const friends = friendships.map((friendship) => mapFriendship(friendship, currentUserId));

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

  /** Returns the public friends list of another user. @params userId */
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

      const friends = friendships.map((friendship) => mapFriendship(friendship, targetUserId));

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

  /** Returns incoming friend requests pending the authenticated user's response. */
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
