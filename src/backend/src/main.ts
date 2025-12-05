import cors from '@fastify/cors';
import type { RegisterInfos, HelloResponse, LoginInfos } from '@ft-transcendence/shared';
import fastifyBetterSqlite3 from '@punkish/fastify-better-sqlite3';
import bcrypt from 'bcrypt';
import Database from 'better-sqlite3';
import Fastify from 'fastify';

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

  fastify.register(fastifyBetterSqlite3, fastifyBetterSqlite3Opts);
  fastify.ready().then(() => {
    fastify.betterSqlite3
      .prepare(
        `
            CREATE TABLE IF NOT EXISTS form (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                email TEXT
            );
        `
      )
      .run();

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
  });

  // Enable CORS for frontend
  fastify.register(cors, {
    origin: ['http://localhost:3000'],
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
