import type { PrismaClientType } from './db/prisma.js';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClientType;
  }
}

export {};
