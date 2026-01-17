import { randomUUID } from 'node:crypto';

import type { JwtPayload } from '@ft-transcendence/shared-types';
import {
  errorResponseSchema,
  loginResponseSchema,
  loginSchema,
  registerResponseSchema,
  registerSchema,
  successResponseSchema,
} from '@ft-transcendence/shared-types';
import bcrypt from 'bcrypt';
import type { FastifyInstance, FastifyReply } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import { type UserRecord } from '../schemas/db.js';
import { cookieBaseOptions } from '../utils/cookies.js';
import { sha256Hex } from '../utils/crypto.js';
import { getBcryptSaltRounds } from '../utils/env.js';
import { getHeaderString } from '../utils/headers.js';
import { durationToMs } from '../utils/time.js';

const ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL ?? '15m';
const REFRESH_TOKEN_TTL = process.env.REFRESH_TOKEN_TTL ?? '7d';

async function establishSession(
  fastify: FastifyInstance,
  reply: FastifyReply,
  user: { id: number; username: string },
  userAgent: string | null
) {
  const now = Date.now();
  const accessExpiresAtMs = now + (durationToMs(ACCESS_TOKEN_TTL) ?? 15 * 60 * 1000);
  const refreshExpiresAtMs = now + (durationToMs(REFRESH_TOKEN_TTL) ?? 7 * 24 * 60 * 60 * 1000);

  const refreshJti = randomUUID();
  const accessPayload = {
    id: user.id,
    username: user.username,
    typ: 'access' as const,
  };
  const authToken = await reply.jwtSign(accessPayload, { expiresIn: ACCESS_TOKEN_TTL });

  const refreshPayload = {
    id: user.id,
    username: user.username,
    typ: 'refresh' as const,
    jti: refreshJti,
  };
  const refreshToken = await reply.jwtSign(refreshPayload, { expiresIn: REFRESH_TOKEN_TTL });

  const refreshHash = sha256Hex(refreshToken);

  fastify.betterSqlite3
    .prepare(
      'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, userAgent) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(user.id, refreshJti, refreshHash, refreshExpiresAtMs, now, userAgent);

  reply.setCookie('authToken', authToken, {
    ...cookieBaseOptions(),
    signed: true,
    expires: new Date(accessExpiresAtMs),
  });

  reply.setCookie('refreshToken', refreshToken, {
    ...cookieBaseOptions(),
    signed: false,
    expires: new Date(refreshExpiresAtMs),
  });
}

export async function registerAuthRoutes(fastify: FastifyInstance): Promise<void> {
  // Account lockout configuration
  const MAX_LOGIN_ATTEMPTS = 5;
  const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

  fastify.withTypeProvider<ZodTypeProvider>().post(
    '/api/login',
    {
      schema: {
        body: loginSchema,
        response: {
          200: loginResponseSchema,
          401: errorResponseSchema,
          429: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const body = request.body;
      const ipAddress = request.ip || null;
      const now = Date.now();

      try {
        // Check for account lockout
        const recentFailures = fastify.betterSqlite3
          .prepare(
            'SELECT COUNT(*) as count FROM LoginAttempts WHERE username = ? AND successful = 0 AND attemptedAtMs > ?'
          )
          .get(body.username, now - LOCKOUT_WINDOW_MS) as { count: number };

        if (recentFailures.count >= MAX_LOGIN_ATTEMPTS) {
          return reply.code(429).send({
            statusCode: 429,
            error: 'Account temporarily locked. Try again in 15 minutes.',
          });
        }

        const stmt = fastify.betterSqlite3.prepare<[string], UserRecord>(
          'SELECT * FROM Users WHERE username = ?'
        );
        const user = stmt.get(body.username);

        if (!user) {
          // Log failed attempt (user not found)
          fastify.betterSqlite3
            .prepare(
              'INSERT INTO LoginAttempts (username, ipAddress, attemptedAtMs, successful) VALUES (?, ?, ?, 0)'
            )
            .run(body.username, ipAddress, now);

          return reply.code(401).send({
            statusCode: 401,
            error: 'Invalid username or password',
          });
        }

        const passwordMatch = await bcrypt.compare(body.password, user.password);

        if (!passwordMatch) {
          // Log failed attempt (wrong password)
          fastify.betterSqlite3
            .prepare(
              'INSERT INTO LoginAttempts (username, ipAddress, attemptedAtMs, successful) VALUES (?, ?, ?, 0)'
            )
            .run(body.username, ipAddress, now);

          return reply.code(401).send({
            statusCode: 401,
            error: 'Invalid username or password',
          });
        }

        // Log successful login
        fastify.betterSqlite3
          .prepare(
            'INSERT INTO LoginAttempts (username, ipAddress, attemptedAtMs, successful) VALUES (?, ?, ?, 1)'
          )
          .run(body.username, ipAddress, now);

        const userAgent = getHeaderString(request.headers['user-agent']) || null;
        await establishSession(fastify, reply, user, userAgent);

        return reply.send({
          statusCode: 200,
          message: 'User has been logged in',
          data: { username: user.username },
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );

  fastify.withTypeProvider<ZodTypeProvider>().post(
    '/api/refresh',
    {
      schema: {
        response: {
          200: successResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const rt = request.cookies.refreshToken as string | undefined;
        if (!rt) return reply.code(401).send({ statusCode: 401, error: 'Unauthorized' });

        const payload = (await fastify.jwt.verify(rt)) as JwtPayload & {
          typ?: string;
          jti?: string;
        };
        if (payload.typ !== 'refresh' || !payload.jti) {
          return reply.code(401).send({ statusCode: 401, error: 'Unauthorized' });
        }

        const tokenHash = sha256Hex(rt);
        const session = fastify.betterSqlite3
          .prepare(
            'SELECT userId, revokedAtMs, expiresAtMs FROM RefreshSessions WHERE tokenHash = ? LIMIT 1'
          )
          .get(tokenHash) as
          | { userId: number; revokedAtMs: number | null; expiresAtMs: number }
          | undefined;

        if (!session || session.userId !== payload.id) {
          return reply.code(401).send({ statusCode: 401, error: 'Unauthorized' });
        }
        if (session.revokedAtMs || session.expiresAtMs <= Date.now()) {
          return reply.code(401).send({ statusCode: 401, error: 'Unauthorized' });
        }

        const now = Date.now();
        const accessExpiresAtMs = now + (durationToMs(ACCESS_TOKEN_TTL) ?? 15 * 60 * 1000);
        const refreshExpiresAtMs =
          now + (durationToMs(REFRESH_TOKEN_TTL) ?? 7 * 24 * 60 * 60 * 1000);

        const newJti = randomUUID();
        const newAccessPayload = {
          id: payload.id,
          username: payload.username,
          typ: 'access' as const,
        };
        const newAuthToken = await reply.jwtSign(newAccessPayload, { expiresIn: ACCESS_TOKEN_TTL });

        const newRefreshPayload = {
          id: payload.id,
          username: payload.username,
          typ: 'refresh' as const,
          jti: newJti,
        };
        const newRefreshToken = await reply.jwtSign(newRefreshPayload, {
          expiresIn: REFRESH_TOKEN_TTL,
        });
        const newRefreshHash = sha256Hex(newRefreshToken);
        const userAgent = getHeaderString(request.headers['user-agent']) || null;

        const tx = fastify.betterSqlite3.transaction(() => {
          fastify.betterSqlite3
            .prepare(
              'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, userAgent) VALUES (?, ?, ?, ?, ?, ?)'
            )
            .run(payload.id, newJti, newRefreshHash, refreshExpiresAtMs, now, userAgent);
          fastify.betterSqlite3
            .prepare('UPDATE RefreshSessions SET revokedAtMs = ? WHERE tokenHash = ?')
            .run(now, tokenHash);
        });
        tx();

        reply.setCookie('authToken', newAuthToken, {
          ...cookieBaseOptions(),
          signed: true,
          expires: new Date(accessExpiresAtMs),
        });
        reply.setCookie('refreshToken', newRefreshToken, {
          ...cookieBaseOptions(),
          signed: false,
          expires: new Date(refreshExpiresAtMs),
        });

        return reply.send({ statusCode: 200, message: 'Refreshed' });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(401).send({ statusCode: 401, error: 'Unauthorized' });
      }
    }
  );

  fastify.withTypeProvider<ZodTypeProvider>().post(
    '/api/logout',
    {
      schema: {
        response: {
          200: successResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const rt = request.cookies.refreshToken as string | undefined;
        if (rt) {
          const tokenHash = sha256Hex(rt);
          fastify.betterSqlite3
            .prepare(
              'UPDATE RefreshSessions SET revokedAtMs = ? WHERE tokenHash = ? AND revokedAtMs IS NULL'
            )
            .run(Date.now(), tokenHash);
        }
      } catch (error) {
        fastify.log.error(error);
      }

      const base = cookieBaseOptions();
      reply.clearCookie('authToken', { ...base, signed: true });
      reply.clearCookie('refreshToken', { ...base, signed: false });
      reply.clearCookie('csrfToken', {
        path: '/',
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
      return reply.send({ statusCode: 200, message: 'Logged out' });
    }
  );

  fastify.withTypeProvider<ZodTypeProvider>().post(
    '/api/register',
    {
      schema: {
        body: registerSchema,
        response: {
          200: registerResponseSchema,
          400: errorResponseSchema,
          409: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const body = request.body;

      try {
        const stmtCopyCheck = fastify.betterSqlite3.prepare(
          'SELECT * FROM Users WHERE email = ? OR username = ?'
        );
        const resultCopyCheck = stmtCopyCheck.all(body.email, body.username);

        if (resultCopyCheck.length !== 0) {
          return reply.code(409).send({
            statusCode: 409,
            error: 'Username or email already used',
          });
        }

        if (body.consentPrivacyPolicy !== true) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Privacy policy consent is required',
          });
        }

        const hashedPassword = await bcrypt.hash(body.password, getBcryptSaltRounds());

        const consentDate = Date.now();

        const tx = fastify.betterSqlite3.transaction(() => {
          const stmt = fastify.betterSqlite3.prepare(
            'INSERT INTO Users (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
          );
          const result = stmt.run(
            body.firstname,
            body.lastname,
            body.username,
            hashedPassword,
            body.email
          );

          const userId = Number(result.lastInsertRowid);

          const consentStmt = fastify.betterSqlite3.prepare(
            'INSERT INTO UserConsents (userId, consentGiven, consentDate) VALUES (?, ?, ?)'
          );
          consentStmt.run(userId, 1, consentDate);

          return userId;
        });

        const userId = tx();

        const userAgent = getHeaderString(request.headers['user-agent']) || null;
        await establishSession(fastify, reply, { id: userId, username: body.username }, userAgent);

        return reply.send({
          statusCode: 200,
          message: 'User has been registered',
          data: {
            firstname: body.firstname,
            lastname: body.lastname,
            username: body.username,
            email: body.email,
          },
          saveId: userId,
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );
}
