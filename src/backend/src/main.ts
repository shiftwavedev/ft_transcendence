import cors from '@fastify/cors';
import type { HelloResponse } from '@ft-transcendence/shared';
import Fastify from 'fastify';

const buildServer = () => {
  const fastify = Fastify({
    logger: true,
  });

  // Enable CORS for frontend
  fastify.register(cors, {
    origin: 'http://localhost:3000',
  });

  // API endpoint
  fastify.get<{ Reply: HelloResponse }>('/api/hello', async (_, reply) => {
    return reply.send({
      statusCode: 200,
      message: 'Hello, world !',
    });
  });

  return fastify;
};

/**
 * @brief Start the server
 * @throws Error if server fails to start
 */
const start = async () => {
  const server = buildServer();
  const port = Number(process.env.PORT) || 8000;
  const host = process.env.HOST || '0.0.0.0';

  try {
    await server.listen({ port, host });
    console.log(`Backend running on http://${host}:${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();
