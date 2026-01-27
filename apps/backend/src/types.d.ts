import { type Database } from 'better-sqlite3';

import type { PrismaClientType } from './db/prisma.js';

declare module 'fastify' {
  interface FastifyInstance {
    betterSqlite3: Database;
    prisma: PrismaClientType;
  }
}

export {};
