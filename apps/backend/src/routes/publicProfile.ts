import { errorResponseSchema, publicProfileResponseSchema } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { getAvatarUrl } from './avatar.js';

export async function registerPublicProfileRoutes(fastify: FastifyInstance): Promise<void> {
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
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { username } = request.params;

      try {
        const profil = await fastify.prisma.users.findUnique({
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

        if (!profil) {
          return reply.code(500).send({
            statusCode: 500,
            error: 'User not found',
          });
        }

        console.log(
          `PROFIL:
          {
            firstname: ${profil.firstname},
            lastname: ${profil.lastname},
            username: ${profil.username},
            email: ${profil.email} ?? '',
            avatar: ${profil.avatar},
            avatarUrl: getAvatarUrl(profil.avatar),
          }`
        );

        return reply.send({
          statusCode: 200,
          message: `Profil de l'utilisateur ${username}`,
          data: {
            id: profil.id,
            username: profil.username,
            firstname: profil.firstname,
            lastname: profil.lastname,
            email: profil.email ?? '',
            avatar: profil.avatar,
            avatarUrl: getAvatarUrl(profil.avatar),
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
