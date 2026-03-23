import type { FastifyCookieOptions } from '@fastify/cookie';
import fCookie from '@fastify/cookie';
import cors from '@fastify/cors';
import fjwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaClient } from '@prisma/client';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';

import { registerStaticPlugin } from '../src/plugins/static.js';
import { registerAdminRoutes } from '../src/routes/admin/index.js';
import { registerAuthRoutes } from '../src/routes/auth.js';
import { registerAvatarRoutes } from '../src/routes/avatar.js';
import { registerChatRoutes } from '../src/routes/chat.js';
import { registerCsrfRoutes } from '../src/routes/csrf.js';
import { registerFriendsRoutes } from '../src/routes/friends.js';
import { registerGameRoutes } from '../src/routes/game.js';
import { registerGdprRoutes } from '../src/routes/gdpr.js';
import { registerProfileRoutes } from '../src/routes/profile.js';
import { registerPublicProfileRoutes } from '../src/routes/publicProfile.js';
import { registerStatsRoutes } from '../src/routes/stats.js';

import { createTestDatabase } from './utils/testDatabase.js';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
    authenticateAdmin(request: FastifyRequest, reply: FastifyReply): Promise<void>;
  }
}

/**
 * @brief Creates a fully configured Fastify server instance for testing
 * @returns Promise resolving to configured Fastify instance with Prisma
 * @since 2026-01-28
 *
 * Uses Prisma migrations as single source of truth for test database schema.
 * Creates isolated file-based SQLite database for each test run.
 */
export async function buildTestServer(): Promise<FastifyInstance> {
  const fastify = Fastify({
    logger: false,
  }).withTypeProvider<ZodTypeProvider>();

  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  // Create temporary file-based SQLite database for isolated testing
  const testDbPath = `./test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.db`;

  // Create Prisma client
  const adapter = new PrismaLibSql({ url: `file:${testDbPath}` });
  const prisma = new PrismaClient({
    adapter,
    log: process.env.DEBUG ? ['query', 'error', 'warn'] : [],
  });

  // Create schema using Prisma migrations (single source of truth)
  await createTestDatabase(prisma);

  fastify.decorate('prisma', prisma);

  // Cleanup Prisma and test database on server close
  fastify.addHook('onClose', async () => {
    await prisma.$disconnect();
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

  fastify.decorate('authenticateAdmin', async (request: FastifyRequest, reply: FastifyReply) => {
    await fastify.authenticate(request, reply);
    if (reply.sent) return;

    const user = request.user as { id?: number };
    if (!user?.id) {
      return reply.code(401).send({ statusCode: 401, error: 'Unauthorized: invalid user payload' });
    }

    const dbUser = await prisma.users.findUnique({
      where: { id: user.id },
      select: { role: true },
    });

    if (!dbUser) {
      return reply.code(401).send({ statusCode: 401, error: 'Unauthorized: user not found' });
    }

    if (dbUser.role !== 'admin') {
      return reply.code(403).send({ statusCode: 403, error: 'Forbidden: admins only' });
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
  await fastify.register(registerCsrfRoutes);
  await fastify.register(registerFriendsRoutes);
  await fastify.register(registerChatRoutes);
  await fastify.register(registerGameRoutes);
  await fastify.register(registerStatsRoutes);
  await fastify.register(registerAdminRoutes);
  await fastify.register(registerStaticPlugin);

  return fastify;
}
