import { stat } from 'node:fs/promises';

import type { FastifyCookieOptions } from '@fastify/cookie';
import fCookie from '@fastify/cookie';
import cors from '@fastify/cors';
import fjwt, { FastifyJWT } from '@fastify/jwt';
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
import Fastify, { FastifyInstance } from 'fastify';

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
    } catch (err) {
      reply.send(err);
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
    origin: ['http://localhost:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // Enable cookie handling
  fastify.register(fCookie, {
    secret: 'my-secret', // !!!! a déplacer dans le .env
    hook: 'onRequest',
    parseOptions: {},
  } as FastifyCookieOptions);

  fastify.register(fjwt, {
    secret: 'super-secret-jwt', // !!!! a déplacer dans le .env

    // Le point crucial : dire à fastify-jwt de regarder dans les cookies
    cookie: {
      cookieName: 'authToken', // Le nom du cookie qui contiendra le JWT
      signed: false, // Le JWT n'est pas "signé" par fastify-cookie (il l'est déjà par fastify-jwt)
    },
  });

  // API endpoint
  // fastify.get<{ Reply: HelloResponse }>('/api/hello', async (_, reply) => {
  //   return reply.send({
  //     statusCode: 200,
  //     message: 'Hello, world !',
  //   });
  // });

  // Endpoint pour définir un cookie
  fastify.get('/api/hello', async (_, reply) => {
    // Définir un cookie nommé 'myCookie' avec une valeur et des options
    reply.setCookie('myCookie', 'maValeurDeCookie', {
      path: '/', // Chemin où le cookie est disponible
      httpOnly: true, // Le cookie n'est pas accessible via JavaScript côté client
      maxAge: 60 * 60 * 24 * 7, // Durée de vie : 7 jours (en secondes)
      secure: false, // Mettre à true si tu utilises HTTPS
    });

    return { message: 'Cookie défini avec succès !' };
  });

  // Endpoint pour lire les cookies
  fastify.get('/get-cookies', async (request, _) => {
    const cookies = request.cookies;
    return { cookies };
  });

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

        //  Creation of the Payload (the data you put in the JWT)
        const id = user?.id;
        const dateExpiration = new Date(Date.now() + 7 * 24 * 3600 * 1000);
        const payload = { id: id, username: user?.username, exp: Number(dateExpiration) };
        const token = await reply.jwtSign(payload);

        // Storing the JWT in a cookie for the client
        reply.setCookie('authToken', token, {
          domain: 'localhost',
          path: '/',
          httpOnly: true, // ESSENTIEL : Protège contre XSS (le JS du navigateur ne peut pas lire ce cookie)
          // secure: process.env.NODE_ENV === 'production', // Vrai en production (HTTPS)
          // sameSite: 'strict',// Bonne pratique contre la CSRF
          secure: false,
          expires: dateExpiration,
        });

        // const stmt1 = fastify.betterSqlite3.prepare(
        //   'SELECT id FROM Users WHERE username = ?'
        // );
        // const resultForeignKey = stmt1.run(body.username)

        const stmt2 = fastify.betterSqlite3.prepare(
          'INSERT INTO JWTTable (username, jwt, exp_date, idUser) VALUES (?, ?, ?, ?)'
        );
        const resultJWT = stmt2.run(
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
