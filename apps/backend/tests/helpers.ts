import type { FastifyCookieOptions } from '@fastify/cookie';
import fCookie from '@fastify/cookie';
import cors from '@fastify/cors';
import fjwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import Database from 'better-sqlite3';
import type { Database as DatabaseType } from 'better-sqlite3';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';

import { PrismaClient } from '../src/generated/prisma/client.js';
import { registerStaticPlugin } from '../src/plugins/static.js';
import { registerAuthRoutes } from '../src/routes/auth.js';
import { registerAvatarRoutes } from '../src/routes/avatar.js';
import { registerGdprRoutes } from '../src/routes/gdpr.js';
import { registerProfileRoutes } from '../src/routes/profile.js';
import { registerPublicProfileRoutes } from '../src/routes/publicProfile.js';

declare module 'fastify' {
  interface FastifyInstance {
    betterSqlite3: DatabaseType;
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
  }
}

/**
 * @brief Creates a fully configured Fastify server instance for testing
 */
export async function buildTestServer(): Promise<FastifyInstance> {
  const fastify = Fastify({
    logger: false,
  }).withTypeProvider<ZodTypeProvider>();

  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  // Create temporary file-based SQLite database for isolated testing
  // Using a file allows both better-sqlite3 and Prisma to share the same database
  const testDbPath = `./test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.db`;
  const db = new Database(testDbPath);

  // Enable foreign key constraints in SQLite (required for cascade deletes)
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS Users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      firstname TEXT NOT NULL,
      lastname TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      email TEXT UNIQUE,
      avatar TEXT
    );
    CREATE TABLE IF NOT EXISTS RefreshSessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      jti TEXT NOT NULL UNIQUE,
      tokenHash TEXT NOT NULL UNIQUE,
      expiresAtMs INTEGER NOT NULL,
      createdAtMs INTEGER NOT NULL,
      revokedAtMs INTEGER,
      userAgent TEXT,
      FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS UserConsents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      consentGiven INTEGER NOT NULL,
      consentDate INTEGER NOT NULL,
      FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS LoginAttempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      ipAddress TEXT,
      attemptedAtMs INTEGER NOT NULL,
      successful INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS Friendships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requesterId INTEGER NOT NULL,
      addresseeId INTEGER NOT NULL,
      status TEXT NOT NULL,
      createdAtMs INTEGER NOT NULL,
      updatedAtMs INTEGER,
      FOREIGN KEY (requesterId) REFERENCES Users(id) ON DELETE CASCADE,
      FOREIGN KEY (addresseeId) REFERENCES Users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS Messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      senderId INTEGER NOT NULL,
      content TEXT NOT NULL,
      createdAtMs INTEGER NOT NULL,
      FOREIGN KEY (senderId) REFERENCES Users(id) ON DELETE CASCADE
    );
  `);

  fastify.decorate('betterSqlite3', db);

  // Create Prisma client with adapter pointing to the same database file
  // Both better-sqlite3 and Prisma now share the same database
  const adapter = new PrismaLibSql({ url: `file:${testDbPath}` });
  const prisma = new PrismaClient({
    adapter,
    log: process.env.DEBUG ? ['query', 'error', 'warn'] : [],
  });

  fastify.decorate('prisma', prisma);

  // Cleanup Prisma and test database on server close
  fastify.addHook('onClose', async () => {
    await prisma.$disconnect();
    db.close();
    // Clean up test database file
    try {
      const fs = await import('node:fs/promises');
      await fs.unlink(testDbPath);
    } catch {
      // Ignore errors if file doesn't exist
    }
  });

  // Register CORS plugin for test environment
  await fastify.register(cors, {
    origin: ['http://localhost:3000'],
    credentials: true,
  });

  // Register cookie plugin with test secret
  await fastify.register(fCookie, {
    secret: 'test-secret',
    hook: 'onRequest',
    parseOptions: {},
  } as FastifyCookieOptions);

  // Register JWT plugin with test secret
  await fastify.register(fjwt, {
    secret: 'test-jwt-secret',
    cookie: {
      cookieName: 'authToken',
      signed: true,
    },
  });

  // Register multipart for file uploads (avatars)
  await fastify.register(multipart, {
    limits: {
      fileSize: 2 * 1024 * 1024, // 2MB max
      files: 1,
    },
  });

  /**
   * @brief Custom authentication middleware for tests
   */
  fastify.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      let token: string | undefined;
      let payload: unknown;
      try {
        payload = await request.jwtVerify();
        const accessPayload = payload as { typ?: string; id?: number };
        if (accessPayload.typ === 'access' && accessPayload.id) {
          (request as FastifyRequest & { user?: { typ?: string; id?: number } }).user =
            accessPayload;
          return;
        }
      } catch {
        token = request.cookies.authToken as string | undefined;
        if (!token) {
          const authHeader = request.headers.authorization;
          if (authHeader?.startsWith('Bearer ')) {
            token = authHeader.substring(7);
          }
        }
        if (token) {
          payload = fastify.jwt.verify(token);
          const accessPayload = payload as { typ?: string; id?: number };
          if (accessPayload.typ === 'access' && accessPayload.id) {
            (request as FastifyRequest & { user?: { typ?: string; id?: number } }).user =
              accessPayload;
            return;
          }
        }
      }
      return reply.code(401).send({
        statusCode: 401,
        error: 'Unauthorized',
      });
    } catch {
      return reply.code(401).send({
        statusCode: 401,
        error: 'Unauthorized',
      });
    }
  });

  /**
   * @brief CSRF protection hook for test environment
   */
  fastify.addHook('preHandler', async (request, reply) => {
    const method = request.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return;
    if (!request.url.startsWith('/api/')) return;
    if (request.url === '/api/csrf') return;
    if (request.url === '/api/refresh') return;

    const csrfCookie = request.cookies.csrfToken as string | undefined;
    const csrfHeader = request.headers['x-csrf-token'] as string | undefined;
    if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
      return reply.code(403).send({ statusCode: 403, error: 'CSRF token missing/invalid' });
    }
  });

  await fastify.register(registerAuthRoutes);
  await fastify.register(registerProfileRoutes);
  await fastify.register(registerPublicProfileRoutes);
  await fastify.register(registerAvatarRoutes);
  await fastify.register(registerGdprRoutes);
  await fastify.register(registerStaticPlugin);

  return fastify;
}
