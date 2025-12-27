import type { FastifyInstance } from 'fastify';

import { createCsrfToken } from '../utils/crypto.js';

export async function registerCsrfRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/api/csrf', async (_request, reply) => {
    const token = createCsrfToken();
    reply.setCookie('csrfToken', token, {
      path: '/',
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
    return reply.send({ statusCode: 200 });
  });
}
