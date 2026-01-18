import fs from 'fs/promises';
import path from 'path';

import type { JwtPayload, RefreshSessionInfo } from '@ft-transcendence/shared-types';
import { errorResponseSchema, publicProfileResponseSchema } from '@ft-transcendence/shared-types';
import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { type UserRecord } from '../schemas/db.js';
import { cookieBaseOptions } from '../utils/cookies.js';
import { getBcryptSaltRounds } from '../utils/env.js';

import { AVATARS_DIR, getAvatarUrl } from './avatar.js';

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
      const userId = (request.user as JwtPayload).id;
      const { username } = request.params;

      try {
        const stmt = fastify.betterSqlite3.prepare<[string], UserRecord>(
          'SELECT * FROM Users WHERE username = ?'
        );
        const profil = stmt.get(username);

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
