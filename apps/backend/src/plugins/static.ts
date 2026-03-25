import path from 'path';

import fastifyStatic from '@fastify/static';
import type { FastifyInstance } from 'fastify';

export async function registerStaticPlugin(fastify: FastifyInstance) {
  const uploadsDir = process.env.UPLOADS_DIR ?? path.join(process.cwd(), 'uploads');
  const frontendDist = process.env.FRONTEND_DIST;

  if (frontendDist) {
    await fastify.register(fastifyStatic, {
      root: frontendDist,
      prefix: '/',
    });

    fastify.setNotFoundHandler(async (request, reply) => {
      const url = request.url;
      if (url.startsWith('/api/') || url.startsWith('/ws/') || url.startsWith('/avatars/')) {
        return reply.code(404).send({ statusCode: 404, error: 'Not Found' });
      }
      return reply.sendFile('index.html');
    });
  }

  // Secure static files for avatars - only accessible to authenticated users
  await fastify.register(async (authenticatedInstance) => {
    if (authenticatedInstance.authenticate) {
      authenticatedInstance.addHook('onRequest', authenticatedInstance.authenticate);
    }

    await authenticatedInstance.register(fastifyStatic, {
      root: path.join(uploadsDir, 'avatars'),
      prefix: '/avatars/',
      decorateReply: false, // Avoid conflict with the frontend static plugin
      setHeaders: (res) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    });
  });
}
