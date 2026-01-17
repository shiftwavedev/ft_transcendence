import path from 'path';

import fastifyStatic from '@fastify/static';
import type { FastifyInstance } from 'fastify';

export async function registerStaticPlugin(fastify: FastifyInstance) {
  // Secure static files for avatars - only accessible to authenticated users
  await fastify.register(async (authenticatedInstance) => {
    // Check if authenticate is decorated (it should be)
    if (authenticatedInstance.authenticate) {
      authenticatedInstance.addHook('onRequest', authenticatedInstance.authenticate);
    }

    await authenticatedInstance.register(fastifyStatic, {
      root: path.join(process.cwd(), 'uploads', 'avatars'),
      prefix: '/avatars/',
      decorateReply: false, // Avoid conflict if other static plugins are registered
      setHeaders: (res) => {
        // Allow cross-origin requests for avatars (frontend is on different port)
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    });
  });
}
