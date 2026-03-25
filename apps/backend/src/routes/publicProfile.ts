import { errorResponseSchema, publicProfileResponseSchema } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { getAvatarUrl } from './avatar.js';

export async function registerPublicProfileRoutes(fastify: FastifyInstance): Promise<void> {
  /** Returns a user's public profile. @params username */
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/users/:username',
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: z.object({
          username: z.string(),
        }),
        response: {
          200: publicProfileResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const username = request.params.username.toLowerCase();

      try {
        const profile = await fastify.prisma.users.findUnique({
          where: { username },
          select: {
            id: true,
            username: true,
            firstname: true,
            lastname: true,
            email: true,
            avatar: true,
          },
        });

        if (!profile) {
          return reply.code(404).send({
            statusCode: 404,
            error: 'User not found',
          });
        }

        return reply.send({
          statusCode: 200,
          message: `Profil de l'utilisateur ${username}`,
          data: {
            id: profile.id,
            username: profile.username,
            firstname: profile.firstname,
            lastname: profile.lastname,
            email: profile.email ?? '',
            avatar: profile.avatar,
            avatarUrl: getAvatarUrl(profile.avatar),
          },
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );
}
