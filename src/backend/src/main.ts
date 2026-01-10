import 'dotenv/config';

import type { FastifyCookieOptions } from '@fastify/cookie';
import fCookie from '@fastify/cookie';
import cors from '@fastify/cors';
import fjwt from '@fastify/jwt';
import fastifyBetterSqlite3 from '@punkish/fastify-better-sqlite3';
import Database from 'better-sqlite3';
import type { FastifyReply, FastifyRequest } from 'fastify';
import Fastify from 'fastify';

import { registerAuthRoutes } from './routes/auth.js';
import { registerCsrfRoutes } from './routes/csrf.js';
import { registerGameRoutes } from './routes/game.js';
import { registerGdprRoutes } from './routes/gdpr.js';
import { registerHelloRoutes } from './routes/hello.js';
import { registerProfileRoutes } from './routes/profile.js';
import { getCorsOrigins, getRequiredEnv } from './utils/env.js';
import { getHeaderString } from './utils/headers.js';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
  }
}

const buildServer = () => {
  const fastify = Fastify({
    logger: true,
  });

  const fastifyBetterSqlite3Opts = {
    class: Database,
    pathToDb: './db.sqlite',
  };

  fastify.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const payload = await request.jwtVerify();

      const accessPayload = payload as { typ?: string; id?: number };

      if (accessPayload.typ !== 'access' || !accessPayload.id) {
        return reply.code(401).send({
          statusCode: 401,
          error: 'Invalid access token',
        });
      }

      const refreshToken = request.cookies.refreshToken as string | undefined;
      if (refreshToken) {
        try {
          const refreshPayload = (await fastify.jwt.verify(refreshToken)) as {
            typ?: string;
            jti?: string;
            id?: number;
          };

          if (
            refreshPayload.typ === 'refresh' &&
            refreshPayload.jti &&
            refreshPayload.id === accessPayload.id
          ) {
            const now = Date.now();
            const sessionCheck = fastify.betterSqlite3
              .prepare(
                'SELECT id FROM RefreshSessions WHERE jti = ? AND userId = ? AND revokedAtMs IS NULL AND expiresAtMs > ? LIMIT 1'
              )
              .get(refreshPayload.jti, accessPayload.id, now) as { id: number } | undefined;

            if (!sessionCheck) {
              return reply.code(401).send({
                statusCode: 401,
                error: 'Session revoked or expired',
              });
            }
            return;
          }
        } catch {
          // If refresh token verification fails, fall through to check for any active session
        }
      }

      // Fallback!!: check if user has at least one active session
      const now = Date.now();
      const activeSession = fastify.betterSqlite3
        .prepare(
          'SELECT id FROM RefreshSessions WHERE userId = ? AND revokedAtMs IS NULL AND expiresAtMs > ? LIMIT 1'
        )
        .get(accessPayload.id, now) as { id: number } | undefined;

      if (!activeSession) {
        return reply.code(401).send({
          statusCode: 401,
          error: 'No active session',
        });
      }
    } catch {
      return reply.code(401).send({
        statusCode: 401,
        error: 'Unauthorized: hook',
      });
    }
  });

  fastify.register(fastifyBetterSqlite3, fastifyBetterSqlite3Opts);
  fastify.ready().then(() => {
    fastify.betterSqlite3
      .prepare(
        `
            CREATE TABLE IF NOT EXISTS Users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                firstname TEXT NOT NULL,
                lastname TEXT NOT NULL,
                username TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE
            );
        `
      )
      .run();

    fastify.betterSqlite3
      .prepare(
        `
          CREATE TABLE IF NOT EXISTS RefreshSessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER NOT NULL,
            jti TEXT NOT NULL UNIQUE,
            tokenHash TEXT NOT NULL UNIQUE,
            expiresAtMs INTEGER NOT NULL,
            createdAtMs INTEGER NOT NULL,
            revokedAtMs INTEGER,
            FOREIGN KEY (userId) REFERENCES Users(id)
          );
        `
      )
      .run();

    // Table Games
    fastify.betterSqlite3
      .prepare(
        `CREATE TABLE IF NOT EXISTS Games (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          gameId TEXT NOT NULL UNIQUE,
          player1Id INTEGER NOT NULL,
          player2Id INTEGER NOT NULL,
          winnerId INTEGER,
          player1Score INTEGER DEFAULT 0,
          player2Score INTEGER DEFAULT 0,
          status TEXT NOT NULL CHECK(status IN ('ongoing', 'finished', 'aborted')),
          createdAtMs INTEGER NOT NULL,
          finishedAtMs INTEGER,
          FOREIGN KEY (player1Id) REFERENCES Users(id),
          FOREIGN KEY (player2Id) REFERENCES Users(id),
          FOREIGN KEY (winnerId) REFERENCES Users(id)
        )`
      )
      .run();

    // Table PlayerStats
    fastify.betterSqlite3
      .prepare(
        `CREATE TABLE IF NOT EXISTS PlayerStats (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          userId INTEGER NOT NULL UNIQUE,
          wins INTEGER DEFAULT 0,
          losses INTEGER DEFAULT 0,
          winrate REAL DEFAULT 0.0,
          createdAtMs INTEGER NOT NULL,
          updatedAtMs INTEGER NOT NULL,
          FOREIGN KEY (userId) REFERENCES Users(id)
        )`
      )
      .run();
  });

  fastify.register(cors, {
    origin: getCorsOrigins(),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    credentials: true,
  });

  fastify.register(fCookie, {
    secret: getRequiredEnv('COOKIE_SECRET'),
    hook: 'onRequest',
    parseOptions: {},
  } as FastifyCookieOptions);

  fastify.register(fjwt, {
    secret: getRequiredEnv('JWT_SECRET'),
    cookie: {
      cookieName: 'authToken',
      signed: true,
    },
  });

  fastify.addHook('preHandler', async (request, reply) => {
    const method = request.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return;
    if (!request.url.startsWith('/api/')) return;
    if (request.url === '/api/csrf') return;

    const origin = getHeaderString(request.headers.origin);
    if (origin && !getCorsOrigins().includes(origin)) {
      return reply.code(403).send({ statusCode: 403, error: 'CSRF origin blocked' });
    }

    const csrfCookie = request.cookies.csrfToken as string | undefined;
    const csrfHeader = getHeaderString(request.headers['x-csrf-token']);
    if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
      return reply.code(403).send({ statusCode: 403, error: 'CSRF token missing/invalid' });
    }
  });

  fastify.register(registerHelloRoutes);
  fastify.register(registerCsrfRoutes);
  fastify.register(registerAuthRoutes);
  fastify.register(registerProfileRoutes);
  fastify.register(registerGdprRoutes);
  fastify.register(registerGameRoutes);

  if (process.env.NODE_ENV !== 'production') {
    fastify.get('/get-cookies', async (request) => {
      return { cookies: request.cookies };
    });
  }

  return fastify;
};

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
