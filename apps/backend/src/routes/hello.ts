import { successResponseSchema } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { z } from 'zod';

type HelloResponse = z.infer<typeof successResponseSchema>;

export async function registerHelloRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.withTypeProvider<ZodTypeProvider>().get<{ Reply: HelloResponse }>(
    '/api/hello',
    {
      schema: {
        response: {
          200: successResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      return reply.send({
        statusCode: 200,
        message: 'Hello, world !',
      });
    }
  );

  // Health check endpoint for Fly.io deployments
  fastify.get('/api/health', async (_request, reply) => {
    return reply.send({ status: 'ok', timestamp: new Date().toISOString() });
  });
}
