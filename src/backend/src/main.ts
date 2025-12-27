import 'dotenv/config';

import { createHash, randomBytes, randomUUID } from 'node:crypto';

import type { FastifyCookieOptions } from '@fastify/cookie';
import fCookie from '@fastify/cookie';
import cors from '@fastify/cors';
import fjwt from '@fastify/jwt';
import type {
  RegisterInfos,
  JwtPayload,
  ProfilInfos,
  HelloResponse,
  LoginInfos,
  EditProfileRequest,
} from '@ft-transcendence/shared';
import fastifyBetterSqlite3 from '@punkish/fastify-better-sqlite3';
import bcrypt from 'bcrypt';
import Database from 'better-sqlite3';
import type { FastifyReply, FastifyRequest } from 'fastify';
import Fastify from 'fastify';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
  }
}

interface UserRecord {
  id: number;
  firstname: string;
  lastname: string;
  username: string;
  password: string;
  email: string;
}

const BCRYPT_SALT_ROUNDS = 12;
const ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL ?? '15m';
const REFRESH_TOKEN_TTL = process.env.REFRESH_TOKEN_TTL ?? '7d';

function getRequiredEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(
      `Missing required env var: ${name}. Create src/backend/.env (copy from src/backend/env.example).`
    );
  }
  return v;
}

function getCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS ?? 'http://localhost:3000';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function durationToMs(input: string): number | null {
  const m = input.trim().match(/^(\d+)([smhd])$/i);
  if (!m) return null;
  const n = Number(m[1]);
  const unit = m[2]?.toLowerCase();
  if (!Number.isFinite(n) || n < 0 || !unit) return null;
  switch (unit) {
    case 's':
      return n * 1000;
    case 'm':
      return n * 60 * 1000;
    case 'h':
      return n * 60 * 60 * 1000;
    case 'd':
      return n * 24 * 60 * 60 * 1000;
    default:
      return null;
  }
}

function cookieBaseOptions() {
  return {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
  };
}

function createCsrfToken(): string {
  return randomBytes(32).toString('hex');
}

function getHeaderString(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  return undefined;
}

const buildServer = () => {
  const fastify = Fastify({
    logger: true,
  });

  const fastifyBetterSqlite3Opts = {
    class: Database,
    pathToDb: './db.sqlite',
  };

  /**
   * @Brief Decorator (Middleware/Pre-Handler) for verification
   * @param request :: The request body containing username and password
   * @param reply :: The reply object
   * @returns The response object
   */
  fastify.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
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
            replacedByJti TEXT,
            FOREIGN KEY (userId) REFERENCES Users(id)
          );
        `
      )
      .run();
  });

  // Enable CORS for frontend
  fastify.register(cors, {
    origin: getCorsOrigins(),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    credentials: true,
  });

  // Enable cookie handling
  fastify.register(fCookie, {
    secret: getRequiredEnv('COOKIE_SECRET'),
    hook: 'onRequest',
    parseOptions: {},
  } as FastifyCookieOptions);

  fastify.register(fjwt, {
    secret: getRequiredEnv('JWT_SECRET'),

    // Le point crucial : dire à fastify-jwt de regarder dans les cookies
    cookie: {
      cookieName: 'authToken', // Le nom du cookie qui contiendra le JWT
      signed: true, // Le cookie est signé par @fastify/cookie (en plus de la signature JWT)
    },
  });

  // CSRF: double-submit token (cookie + header) on all state-changing /api routes
  fastify.get('/api/csrf', async (_request, reply) => {
    const token = createCsrfToken();
    reply.setCookie('csrfToken', token, {
      path: '/',
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
    return reply.send({ statusCode: 200 });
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

  fastify.get<{ Reply: HelloResponse }>('/api/hello', async (_, reply) => {
    return reply.send({
      statusCode: 200,
      message: 'Hello, world !',
    });
  });

  // Debug only: inspect cookies in development
  if (process.env.NODE_ENV !== 'production') {
    fastify.get('/get-cookies', async (request) => {
      return { cookies: request.cookies };
    });
  }

  /**
   * @brief Login endpoint with bcrypt password verification
   * @param request :: The request body containing username and password
   * @param reply :: The reply object
   * @returns The response object
   */
  fastify.post<{ Body: LoginInfos }>(
    '/api/login',
    {
      schema: {
        body: {
          type: 'object',
          required: ['username', 'password'],
          properties: {
            username: { type: 'string', minLength: 1 },
            password: { type: 'string', minLength: 1 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const body = request.body;

      try {
        const stmt = fastify.betterSqlite3.prepare<[string], UserRecord>(
          'SELECT * FROM Users WHERE username = ?'
        );
        const user = stmt.get(body.username);

        if (!user) {
          return reply.code(401).send({
            statusCode: 401,
            error: 'Invalid username or password',
          });
        }

        const passwordMatch = await bcrypt.compare(body.password, user.password);

        if (!passwordMatch) {
          return reply.code(401).send({
            statusCode: 401,
            error: 'Invalid username or password',
          });
        }

        const now = Date.now();
        const accessExpiresAtMs = now + (durationToMs(ACCESS_TOKEN_TTL) ?? 15 * 60 * 1000);
        const refreshExpiresAtMs =
          now + (durationToMs(REFRESH_TOKEN_TTL) ?? 7 * 24 * 60 * 60 * 1000);

        const accessPayload = { id: user.id, username: user.username, typ: 'access' as const };
        const authToken = await reply.jwtSign(accessPayload, { expiresIn: ACCESS_TOKEN_TTL });

        const refreshJti = randomUUID();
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
            'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs) VALUES (?, ?, ?, ?, ?)'
          )
          .run(user.id, refreshJti, refreshHash, refreshExpiresAtMs, now);

        // Storing the JWT in a cookie for the client
        reply.setCookie('authToken', authToken, {
          ...cookieBaseOptions(),
          signed: true,
          expires: new Date(accessExpiresAtMs),
        });

        // Refresh token cookie (JWT-signed; cookie itself not signed to keep parsing simple)
        reply.setCookie('refreshToken', refreshToken, {
          ...cookieBaseOptions(),
          signed: false,
          expires: new Date(refreshExpiresAtMs),
        });

        // const stmt1 = fastify.betterSqlite3.prepare(
        //   'SELECT id FROM Users WHERE username = ?'
        // );
        // const resultForeignKey = stmt1.run(body.username)

        // NOTE: I intentionally do NOT store JWTs in DB. If we need revocation/rotation,
        // we'll store refresh sessions (hashed) instead of access tokens.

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

  fastify.post('/api/refresh', async (request, reply) => {
    try {
      const rt = request.cookies.refreshToken as string | undefined;
      if (!rt) return reply.code(401).send({ statusCode: 401, error: 'Unauthorized' });

      const payload = (await fastify.jwt.verify(rt)) as JwtPayload & { typ?: string; jti?: string };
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
      const refreshExpiresAtMs = now + (durationToMs(REFRESH_TOKEN_TTL) ?? 7 * 24 * 60 * 60 * 1000);

      const newJti = randomUUID();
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

      // Rotate in a transaction
      const tx = fastify.betterSqlite3.transaction(() => {
        fastify.betterSqlite3
          .prepare(
            'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs) VALUES (?, ?, ?, ?, ?)'
          )
          .run(payload.id, newJti, newRefreshHash, refreshExpiresAtMs, now);
        fastify.betterSqlite3
          .prepare(
            'UPDATE RefreshSessions SET revokedAtMs = ?, replacedByJti = ? WHERE tokenHash = ?'
          )
          .run(now, newJti, tokenHash);
      });
      tx();

      const newAccessPayload = {
        id: payload.id,
        username: payload.username,
        typ: 'access' as const,
      };
      const newAccessToken = await reply.jwtSign(newAccessPayload, { expiresIn: ACCESS_TOKEN_TTL });

      reply.setCookie('authToken', newAccessToken, {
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
  });

  fastify.put<{ Body: EditProfileRequest }>(
    '/api/edit',
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: 'object',
          properties: {
            firstname: { type: 'string', minLength: 1, maxLength: 50 },
            lastname: { type: 'string', minLength: 1, maxLength: 50 },
            username: { type: 'string', minLength: 3, maxLength: 30 },
            email: { type: 'string', format: 'email', maxLength: 255 },
          },
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;

      try {
        const body = request.body;

        const getUserStmt = fastify.betterSqlite3.prepare<[number], UserRecord>(
          'SELECT * FROM Users WHERE id = ?'
        );
        const currentUser = getUserStmt.get(userId);

        if (!currentUser) {
          return reply.code(404).send({
            statusCode: 404,
            error: 'User not found',
          });
        }

        if (body.username || body.email) {
          const checkDuplicateStmt = fastify.betterSqlite3.prepare(
            'SELECT id FROM Users WHERE (email = ? OR username = ?) AND id != ?'
          );
          const duplicateCheck = checkDuplicateStmt.get(
            body.email ?? currentUser.email,
            body.username ?? currentUser.username,
            userId
          );

          if (duplicateCheck) {
            return reply.code(409).send({
              statusCode: 409,
              error: 'Username or email already used',
            });
          }
        }

        const updateFields: string[] = [];
        const updateValues: unknown[] = [];

        if (body.firstname !== undefined) {
          updateFields.push('firstname = ?');
          updateValues.push(body.firstname);
        }
        if (body.lastname !== undefined) {
          updateFields.push('lastname = ?');
          updateValues.push(body.lastname);
        }
        if (body.username !== undefined) {
          updateFields.push('username = ?');
          updateValues.push(body.username);
        }
        if (body.email !== undefined) {
          updateFields.push('email = ?');
          updateValues.push(body.email);
        }

        if (updateFields.length === 0) {
          return reply.send({
            statusCode: 200,
            message: 'No changes provided',
            data: {
              firstname: currentUser.firstname,
              lastname: currentUser.lastname,
              username: currentUser.username,
              email: currentUser.email,
            },
          });
        }

        updateValues.push(userId);
        const updateQuery = `UPDATE Users SET ${updateFields.join(', ')} WHERE id = ?`;
        const updateStmt = fastify.betterSqlite3.prepare(updateQuery);
        updateStmt.run(...updateValues);

        const getUpdatedUserStmt = fastify.betterSqlite3.prepare<[number], UserRecord>(
          'SELECT * FROM Users WHERE id = ?'
        );
        const updatedUser = getUpdatedUserStmt.get(userId);

        if (!updatedUser) {
          return reply.code(404).send({
            statusCode: 404,
            error: 'User not found after update',
          });
        }

        return reply.send({
          statusCode: 200,
          message: 'Profile updated successfully',
          data: {
            firstname: updatedUser.firstname,
            lastname: updatedUser.lastname,
            username: updatedUser.username,
            email: updatedUser.email,
          },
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

  fastify.post('/api/logout', async (request, reply) => {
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
  });

  /**
   * @Brief Route Usage Example:
   * @param request :: The request body
   * @param reply :: The reply object
   * @returns The response object
   */
  fastify.get('/api/profile', { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const userId = (request.user as JwtPayload).id;
    try {
      const stmt = fastify.betterSqlite3.prepare('SELECT * FROM Users WHERE id = ?');
      const profil = stmt.get(userId) as ProfilInfos;

      return reply.send({
        statusCode: 200,
        message: `Profil de l'utilisateur ${userId}`,
        data: request.user,
        profil: {
          firstname: profil.firstname,
          lastname: profil.lastname,
          username: profil.username,
          email: profil.email,
        },
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({
        statusCode: 500,
        error: 'Internal server error',
      });
    }
  });

  /**
   * @brief Register a new user with bcrypt password hashing
   * @param request :: The request body
   * @param reply :: The reply object
   * @returns The response object
   */
  fastify.post<{ Body: RegisterInfos }>(
    '/api/register',
    {
      schema: {
        body: {
          type: 'object',
          required: ['firstname', 'lastname', 'username', 'password', 'email'],
          properties: {
            firstname: { type: 'string', minLength: 1, maxLength: 50 },
            lastname: { type: 'string', minLength: 1, maxLength: 50 },
            username: { type: 'string', minLength: 3, maxLength: 30 },
            password: {
              type: 'string',
              minLength: 12,
              maxLength: 128,
              pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&]).+$',
            },
            email: { type: 'string', format: 'email', maxLength: 255 },
          },
          additionalProperties: false,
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

        const hashedPassword = await bcrypt.hash(body.password, BCRYPT_SALT_ROUNDS);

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

        return reply.send({
          statusCode: 200,
          message: 'User has been registered',
          data: {
            firstname: body.firstname,
            lastname: body.lastname,
            username: body.username,
            email: body.email,
          },
          saveId: result.lastInsertRowid,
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
