import cors from '@fastify/cors';
import type { RegisterInfos, FormulaireInfos, HelloResponse } from '@ft-transcendence/shared';
import fastifyBetterSqlite3 from '@punkish/fastify-better-sqlite3';
import Database from 'better-sqlite3';
import Fastify from 'fastify';

/**
 * @interface FormRow
 * @brief Structure of the 'form' database table
 *
 * @property {number} id Auto-incremented identifier (PRIMARY KEY)
 * @property {string} name User's name
 * @property {string} email User's email
 */
interface FormRow {
  id: number;
  name: string;
  email: string;
}
interface ListUsers {
  id: number;
  username: string;
}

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
            CREATE TABLE IF NOT EXISTS Register (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                firstname TEXT,
                lastname TEXT,
                username TEXT,
                password TEXT,
                email TEXT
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

  fastify.get<{ Reply: { statusCode: number; Users: FormRow[] } }>(
    '/api/miniformulaire',
    async (_, reply) => {
      const stmt = fastify.betterSqlite3.prepare<[], FormRow>('SELECT * FROM form');
      const users: FormRow[] = [];

      for (const user of stmt.iterate()) {
        users.push({
          id: user.id,
          name: user.name,
          email: user.email,
        });
      }

      return reply.send({
        statusCode: 200,
        Users: users,
      });
    }
  );

  fastify.post('/api/miniformulaire', async (request, reply) => {
    const body = request.body as FormulaireInfos | null;
    if (!body || !body.name || !body.email) {
      return reply.code(400).send({
        statusCode: 400,
        error: 'Name and email are required',
      });
    }

    const stmt = fastify.betterSqlite3.prepare('INSERT INTO form (name, email) VALUES (?, ?)');
    const result = stmt.run(body.name, body.email);

    return reply.send({
      message: 'data has been sent',
      data: body,
      saveId: result.lastInsertRowid,
    });
  });

  fastify.get<{ Reply: { statusCode: number; Users: ListUsers[] } }>(
    '/api/register',
    async (_, reply) => {
      const stmt = fastify.betterSqlite3.prepare<[], ListUsers>('SELECT * FROM register');
      const users: ListUsers[] = [];

      for (const user of stmt.iterate()) {
        users.push({
          id: user.id,
          username: user.username,
        });
      }

      return reply.send({
        statusCode: 200,
        Users: users,
      });
    }
  );

  fastify.post('/api/register', async (request, reply) => {
    const body = request.body as RegisterInfos | null;

    // modifier pour respecter le fait que tout les champs soit rempli
    if (!body) {
      return reply.code(400).send({
        statusCode: 400,
        error: 'FisrtName, lastName, Username, Password and Email are required',
      });
    }

    const stmtCopyCheck = fastify.betterSqlite3.prepare(
      'SELECT COUNT(username) FROM register WHERE email = ? OR username = ?'
    );
    const resultCopyCheck = stmtCopyCheck.run(body.email, body.username);

    if (!resultCopyCheck) {
      // modifier pour que le hash du password soit enregistrer , ne pas oublier d'ajouter le sel
      const stmt = fastify.betterSqlite3.prepare(
        'INSERT INTO register (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
      );
      const result = stmt.run(
        body.firstname,
        body.lastname,
        body.username,
        body.password,
        body.email
      );

      return reply.send({
        statusCode: 200,
        message: 'User has been registred',
        data: body,
        saveId: result.lastInsertRowid,
      });
    }
    return reply.code(400).send({
      statusCode: 400,
      error: 'username or email already used',
    });
  });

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
