import { successResponseSchema } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { createCsrfToken } from '../utils/crypto.js';

const csrfResponseSchema = successResponseSchema.extend({
  token: z.string(),
});

export async function registerCsrfRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/csrf',
    {
      schema: {
        response: {
          200: csrfResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      const token = createCsrfToken();
      reply.setCookie('csrfToken', token, {
        path: '/',
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
      return reply.send({ statusCode: 200, message: 'CSRF token generated', token });
    }
  );
}
