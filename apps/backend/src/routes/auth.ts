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

import { MAX_LOGIN_ATTEMPTS, LOCKOUT_WINDOW_MS } from '../constants/auth.js';
import { clearAuthCookies, cookieBaseOptions } from '../utils/cookies.js';
import { sha256Hex } from '../utils/crypto.js';
import { getBcryptSaltRounds } from '../utils/env.js';
import { getHeaderString } from '../utils/headers.js';
import { durationToMs } from '../utils/time.js';

const ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL ?? '15m';
const REFRESH_TOKEN_TTL = process.env.REFRESH_TOKEN_TTL ?? '7d';

async function establishSession(
  fastify: FastifyInstance,
  reply: FastifyReply,
  user: { id: number; username: string; role: string },
  userAgent: string | null
) {
  const now = Date.now();
  const accessExpiresAtMs = now + (durationToMs(ACCESS_TOKEN_TTL) ?? 15 * 60 * 1000);
  const refreshExpiresAtMs = now + (durationToMs(REFRESH_TOKEN_TTL) ?? 7 * 24 * 60 * 60 * 1000);

  const refreshJti = randomUUID();
  const accessPayload = {
    id: user.id,
    username: user.username,
    role: user.role,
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

  await fastify.prisma.refreshSessions.create({
    data: {
      userId: user.id,
      jti: refreshJti,
      tokenHash: refreshHash,
      expiresAtMs: refreshExpiresAtMs,
      createdAtMs: now,
      userAgent: userAgent,
    },
  });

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
  /**
   * Authenticates a user and issues JWT access + refresh token cookies.
   * @body username
   * @body password
   */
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
      const body = { ...request.body, username: request.body.username.toLowerCase() };
      const ipAddress = request.ip || null;
      const now = Date.now();

      try {
        // Check for account lockout
        const recentFailures = await fastify.prisma.loginAttempts.count({
          where: {
            username: body.username,
            successful: 0,
            attemptedAtMs: {
              gt: now - LOCKOUT_WINDOW_MS,
            },
          },
        });

        if (recentFailures >= MAX_LOGIN_ATTEMPTS) {
          return reply.code(429).send({
            statusCode: 429,
            error: 'Account temporarily locked. Try again in 15 minutes.',
          });
        }

        const user = await fastify.prisma.users.findUnique({
          where: { username: body.username },
        });

        if (!user) {
          // Log failed attempt (user not found)
          await fastify.prisma.loginAttempts.create({
            data: {
              username: body.username,
              ipAddress,
              attemptedAtMs: now,
              successful: 0,
            },
          });

          return reply.code(401).send({
            statusCode: 401,
            error: 'Invalid username or password',
          });
        }

        const passwordMatch = await bcrypt.compare(body.password, user.password);

        if (!passwordMatch) {
          // Log failed attempt (wrong password)
          await fastify.prisma.loginAttempts.create({
            data: {
              username: body.username,
              ipAddress,
              attemptedAtMs: now,
              successful: 0,
            },
          });

          return reply.code(401).send({
            statusCode: 401,
            error: 'Invalid username or password',
          });
        }

        // Log successful login
        await fastify.prisma.loginAttempts.create({
          data: {
            username: body.username,
            ipAddress,
            attemptedAtMs: now,
            successful: 1,
          },
        });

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

  /** Rotates the refresh token cookie and reissues a new access token. */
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
        const refreshToken = request.cookies.refreshToken as string | undefined;
        if (!refreshToken) return reply.code(401).send({ statusCode: 401, error: 'Unauthorized' });

        const payload = (await fastify.jwt.verify(refreshToken)) as JwtPayload & {
          typ?: string;
          jti?: string;
        };
        if (payload.typ !== 'refresh' || !payload.jti) {
          return reply.code(401).send({ statusCode: 401, error: 'Unauthorized' });
        }

        const tokenHash = sha256Hex(refreshToken);
        const session = await fastify.prisma.refreshSessions.findUnique({
          where: { tokenHash },
          select: {
            userId: true,
            revokedAtMs: true,
            expiresAtMs: true,
          },
        });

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
          role: payload.role ?? 'user',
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

        await fastify.prisma.$transaction([
          fastify.prisma.refreshSessions.create({
            data: {
              userId: payload.id,
              jti: newJti,
              tokenHash: newRefreshHash,
              expiresAtMs: refreshExpiresAtMs,
              createdAtMs: now,
              userAgent,
            },
          }),
          fastify.prisma.refreshSessions.update({
            where: { tokenHash },
            data: { revokedAtMs: now },
          }),
        ]);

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

  /** Revokes the current refresh token and clears auth cookies. */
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
          await fastify.prisma.refreshSessions.updateMany({
            where: {
              tokenHash,
              revokedAtMs: null,
            },
            data: {
              revokedAtMs: Date.now(),
            },
          });
        }
      } catch (error) {
        fastify.log.error(error);
      }

      clearAuthCookies(reply);
      return reply.send({ statusCode: 200, message: 'Logged out' });
    }
  );

  /**
   * Registers a new user account and opens a session.
   * @body firstname, lastname, username, password, email
   * @body language - Optional, defaults to 'en'
   * @body consentPrivacyPolicy - Must be true
   */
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
      const username = body.username.toLowerCase();
      const email = body.email.toLowerCase();

      try {
        const existingUser = await fastify.prisma.users.findFirst({
          where: {
            OR: [{ email }, { username }],
          },
        });

        if (existingUser) {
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

        const newUser = await fastify.prisma.users.create({
          data: {
            firstname: body.firstname,
            lastname: body.lastname,
            username,
            password: hashedPassword,
            email,
            language: body.language ?? 'en',
            UserConsents: {
              create: {
                consentGiven: 1,
                consentDate,
              },
            },
          },
        });

        const userAgent = getHeaderString(request.headers['user-agent']) || null;
        await establishSession(
          fastify,
          reply,
          { id: newUser.id, username: newUser.username, role: newUser.role },
          userAgent
        );

        return reply.send({
          statusCode: 200,
          message: 'User has been registered',
          data: {
            firstname: body.firstname,
            lastname: body.lastname,
            username,
            email,
          },
          saveId: newUser.id,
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
