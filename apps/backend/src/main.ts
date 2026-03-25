import dotenv from 'dotenv';
dotenv.config({ override: false });

import { timingSafeEqual } from 'crypto';

import type { FastifyCookieOptions } from '@fastify/cookie';
import fCookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import fjwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import websockets from '@fastify/websocket';
import type { FastifyReply, FastifyRequest } from 'fastify';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';

import {
  CLEANUP_INTERVAL_MS,
  EXPIRED_SESSION_RETENTION_MS,
  LOGIN_ATTEMPT_RETENTION_MS,
  MULTIPART_MAX_FILE_SIZE_BYTES,
} from './constants/server.js';
import { prisma } from './db/prisma.js';
import { registerStaticPlugin } from './plugins/static.js';
import { registerAchievementsRoutes } from './routes/achievements.js';
import { registerAdminRoutes } from './routes/admin/index.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerAvatarRoutes } from './routes/avatar.js';
import { registerChatRoutes } from './routes/chat.js';
import { registerCsrfRoutes } from './routes/csrf.js';
import { registerFriendsRoutes } from './routes/friends.js';
import { registerGameRoutes } from './routes/game.js';
import { registerGdprRoutes } from './routes/gdpr.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerProfileRoutes } from './routes/profile.js';
import { registerPublicProfileRoutes } from './routes/publicProfile.js';
import { registerStatsRoutes } from './routes/stats.js';
import { getCorsOrigins, getRequiredEnv } from './utils/env.js';
import { getHeaderString } from './utils/headers.js';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
    authenticateAdmin(request: FastifyRequest, reply: FastifyReply): Promise<void>;
  }
}

const buildServer = () => {
  const fastify = Fastify({
    logger: true,
    trustProxy: true,
  }).withTypeProvider<ZodTypeProvider>();

  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  // Register CORS FIRST - before any routes or other plugins
  const corsOrigins = getCorsOrigins();
  fastify.register(cors, {
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    credentials: true,
  });

  fastify.log.info({ corsOrigins }, 'CORS configured with origins');

  fastify.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', ...corsOrigins],
        connectSrc: ["'self'", ...corsOrigins],
      },
    },
    crossOriginEmbedderPolicy: false, // Allow avatar images
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow images from other origins
  });

  fastify.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    // Exempt session-critical endpoints — a rate-limit block here would silently
    // break the user's session (refresh) or make CSRF validation impossible.
    // Also exempt the health check endpoint for deployment infrastructure.
    allowList: (req) =>
      req.url === '/api/csrf' || req.url === '/api/refresh' || req.url === '/api/health',
  });

  /**
   * Verifies the access token then checks session validity via one of two paths:
   * 1. If a refresh token cookie is present, validates it against the DB (detects revocation).
   * 2. Otherwise, falls back to checking whether the user has any non-expired session.
   * Updates lastSeenAtMs fire-and-forget in both cases.
   */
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
            const sessionCheck = await prisma.refreshSessions.findFirst({
              where: {
                jti: refreshPayload.jti,
                userId: accessPayload.id,
                revokedAtMs: null,
                expiresAtMs: {
                  gt: now,
                },
              },
              select: {
                id: true,
              },
            });

            if (!sessionCheck) {
              return reply.code(401).send({
                statusCode: 401,
                error: 'Session revoked or expired',
              });
            }
            // Fire-and-forget: update last seen timestamp
            prisma.users
              .update({ where: { id: accessPayload.id }, data: { lastSeenAtMs: Date.now() } })
              .catch((err) => fastify.log.warn(err, 'Failed to update lastSeenAtMs'));
            return;
          }
        } catch {
          // If refresh token verification fails, fall through to check for any active session
        }
      }

      // Fallback: check if user has at least one active session
      const now = Date.now();
      const activeSession = await prisma.refreshSessions.findFirst({
        where: {
          userId: accessPayload.id,
          revokedAtMs: null,
          expiresAtMs: {
            gt: now,
          },
        },
        select: {
          id: true,
        },
      });

      if (!activeSession) {
        return reply.code(401).send({
          statusCode: 401,
          error: 'No active session',
        });
      }
      // Fire-and-forget: update last seen timestamp
      prisma.users
        .update({ where: { id: accessPayload.id }, data: { lastSeenAtMs: Date.now() } })
        .catch(() => {});
    } catch {
      return reply.code(401).send({
        statusCode: 401,
        error: 'Unauthorized: hook',
      });
    }
  });

  fastify.decorate('prisma', prisma);

  fastify.decorate('authenticateAdmin', async (request: FastifyRequest, reply: FastifyReply) => {
    await fastify.authenticate(request, reply);
    if (reply.sent) return;

    const user = request.user as { id?: number };
    if (!user.id) {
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

  // Add Prisma disconnect hook on server close
  fastify.addHook('onClose', async () => {
    await prisma.$disconnect();
    fastify.log.info('Prisma Client disconnected');
  });

  // Session cleanup: remove expired sessions older than 7 days past expiry
  fastify.ready().then(() => {
    const cleanupExpiredSessions = async () => {
      const cutoff = Date.now() - EXPIRED_SESSION_RETENTION_MS;
      const result = await prisma.refreshSessions.deleteMany({
        where: {
          expiresAtMs: {
            lt: cutoff,
          },
        },
      });
      if (result.count > 0) {
        fastify.log.info({ deletedSessions: result.count }, 'Cleaned up expired sessions');
      }

      // Also cleanup old login attempts (older than 30 days)
      const loginCutoff = Date.now() - LOGIN_ATTEMPT_RETENTION_MS;
      await prisma.loginAttempts.deleteMany({
        where: {
          attemptedAtMs: {
            lt: loginCutoff,
          },
        },
      });
    };

    // Run cleanup on startup
    cleanupExpiredSessions().catch((err) => {
      fastify.log.error(err, 'Failed to cleanup expired sessions on startup');
    });

    // Schedule cleanup every 24 hours
    setInterval(() => {
      cleanupExpiredSessions().catch((err) => {
        fastify.log.error(err, 'Failed to cleanup expired sessions');
      });
    }, CLEANUP_INTERVAL_MS);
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

  // Register multipart for file uploads (avatars)
  fastify.register(multipart, {
    limits: {
      fileSize: MULTIPART_MAX_FILE_SIZE_BYTES,
      files: 1, // Only 1 file at a time
    },
  });

  // Register WebSocket support
  fastify.register(websockets); // ← NEW

  // Static files for avatars
  fastify.register(registerStaticPlugin);

  fastify.addHook('preHandler', async (request, reply) => {
    const method = request.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return;
    if (!request.url.startsWith('/api/')) return;
    if (request.url === '/api/csrf') return;
    if (request.url === '/api/refresh') return;

    const csrfCookie = request.cookies.csrfToken as string | undefined;
    const csrfHeader = getHeaderString(request.headers['x-csrf-token']);

    // Use timing-safe comparison to prevent timing attacks
    if (!csrfCookie || !csrfHeader) {
      return reply.code(403).send({ statusCode: 403, error: 'CSRF token missing' });
    }

    if (csrfCookie.length !== csrfHeader.length) {
      return reply.code(403).send({ statusCode: 403, error: 'CSRF token invalid' });
    }

    const isValid = timingSafeEqual(Buffer.from(csrfCookie), Buffer.from(csrfHeader));
    if (!isValid) {
      return reply.code(403).send({ statusCode: 403, error: 'CSRF token invalid' });
    }
  });

  fastify.register(registerHealthRoutes);
  fastify.register(registerCsrfRoutes);
  fastify.register(registerAuthRoutes);
  fastify.register(registerProfileRoutes);
  fastify.register(registerPublicProfileRoutes);
  fastify.register(registerAvatarRoutes);
  fastify.register(registerFriendsRoutes);
  fastify.register(registerGdprRoutes);
  fastify.register(registerChatRoutes);
  fastify.register(registerGameRoutes);
  fastify.register(registerStatsRoutes);
  fastify.register(registerAdminRoutes);
  fastify.register(registerAchievementsRoutes);

  if (process.env.NODE_ENV !== 'production') {
    fastify.get('/get-cookies', async (request) => {
      return { cookies: request.cookies };
    });
  }

  // Graceful shutdown hook
  fastify.addHook('onClose', async () => {
    fastify.log.info('Server is shutting down, closing all connections...');
    const { GameManager } = await import('./services/game/GameManager.js');
    const gameManager = GameManager.getInstance();
    await gameManager.shutdown();
    fastify.log.info('All game connections closed and marked as abandoned');
  });

  return fastify;
};

const start = async () => {
  const server = buildServer();
  const port = Number(process.env.PORT) || 8000;
  const host = process.env.HOST || '0.0.0.0';

  try {
    await server.listen({ port, host });
    server.log.info(`Backend running on http://${host}:${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();
