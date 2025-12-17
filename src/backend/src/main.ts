import 'dotenv/config';

import { randomBytes } from 'node:crypto';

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
        error: 'Unauthorized',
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
            CREATE TABLE IF NOT EXISTS JWTtable (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL,
                jwt TEXT NOT NULL,
                exp_date INTEGER NOT NULL,
                idUser INTEGER,
                FOREIGN KEY (idUser) REFERENCES Users(id)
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

        // Creation of the JWT payload
        const dateExpiration = new Date(Date.now() + 7 * 24 * 3600 * 1000);
        const payload = { id: String(user.id), username: user.username };
        const token = await reply.jwtSign(payload, { expiresIn: '7d' });

        // Storing the JWT in a cookie for the client
        reply.setCookie('authToken', token, {
          path: '/',
          httpOnly: true, // ESSENTIEL : Protège contre XSS (le JS du navigateur ne peut pas lire ce cookie)
          signed: true,
          // secure: process.env.NODE_ENV === 'production', // Vrai en production (HTTPS)
          // sameSite: 'strict',// Bonne pratique contre la CSRF
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          expires: dateExpiration,
        });

        // const stmt1 = fastify.betterSqlite3.prepare(
        //   'SELECT id FROM Users WHERE username = ?'
        // );
        // const resultForeignKey = stmt1.run(body.username)

        const stmt2 = fastify.betterSqlite3.prepare(
          'INSERT INTO JWTTable (username, jwt, exp_date, idUser) VALUES (?, ?, ?, ?)'
        );
        stmt2.run(
          body.username,
          token,
          Number(dateExpiration),
          // resultForeignKey
          user.id
        );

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
