import type { HelloResponse } from '@ft-transcendence/shared';
import type { FastifyInstance } from 'fastify';

export async function registerHelloRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get<{ Reply: HelloResponse }>('/api/hello', async (_request, reply) => {
    return reply.send({
      statusCode: 200,
      message: 'Hello, world !',
    });
  });
}
