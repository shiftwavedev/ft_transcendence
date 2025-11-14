import cors from '@fastify/cors';
import Fastify from 'fastify';

/**
 * @brief Initialize and configure the Fastify server
 * @returns Configured Fastify instance
 * @since 0.0.0
 */
const buildServer = () => {
  const fastify = Fastify({
    logger: true,
  });

  // Enable CORS for frontend
  fastify.register(cors, {
    origin: 'http://localhost:3000',
  });

  // API endpoint
  fastify.get('/api/hello', async () => {
    return { message: 'Hello, world !' };
  });

  return fastify;
};

/**
 * @brief Start the server
 * @throws Error if server fails to start
 * @since 0.0.0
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
