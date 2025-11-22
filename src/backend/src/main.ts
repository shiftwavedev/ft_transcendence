import { markAsUntransferable } from 'worker_threads';

import cors from '@fastify/cors';
import type { FormulaireInfos, HelloResponse } from '@ft-transcendence/shared';
import fastifyBetterSqlite3 from '@punkish/fastify-better-sqlite3';
import Database from 'better-sqlite3';
import Fastify from 'fastify';

const buildServer = () => {
  const fastify = Fastify({
    logger: true,
  });

  const fastifyBetterSqlite3Opts = {
    class: Database,
    pathToDb: './db.sqlite',
  };

  fastify.register(fastifyBetterSqlite3, fastifyBetterSqlite3Opts);
  fastify.ready().then(() => {
    fastify.betterSqlite3
      .prepare(
        `
            CREATE TABLE IF NOT EXISTS form (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                email TEXT
            )
        `
      )
      .run();
  });

  // Enable CORS for frontend
  fastify.register(cors, {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // API endpoint
  fastify.get<{ Reply: HelloResponse }>('/api/hello', async (_, reply) => {
    return reply.send({
      statusCode: 200,
      message: 'Hello, world !',
    });
  });

  fastify.get('/api/miniformulaire', async (_, reply) => {
    const stmt = fastify.betterSqlite3.prepare('SELECT * FROM form');
    const users = [];

    for (const user of stmt.iterate()) {
      users.push({
        id: user.id,
        name: user.name,
        email: user.email,
      });
    }

    return reply.send({
      statusCode: 200,
      Users: users,
    });
  });

  fastify.post('/api/miniformulaire', async (request, reply) => {
    const body = request.body as FormulaireInfos | null;
    if (body) {
      const stmt = fastify.betterSqlite3.prepare('INSERT INTO form (name, email) VALUES (?, ?)');
      const result = stmt.run(body.name, body.email);

      return reply.send({
        message: 'data has been sent',
        data: body,
        saveId: result.lastInsertRowid,
      });
    }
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
