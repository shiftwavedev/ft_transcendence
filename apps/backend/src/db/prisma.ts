import { PrismaLibSql } from '@prisma/adapter-libsql';

import { PrismaClient } from '../generated/prisma/client.js';

/**
 * Database URL from environment or default to local SQLite file
 */
const databaseUrl = process.env.DATABASE_URL || 'file:./prisma/db.sqlite';

/**
 * Create Prisma adapter for libSQL with database configuration
 */
const adapter = new PrismaLibSql({
  url: databaseUrl,
});

/**
 * Singleton PrismaClient instance with SQLite adapter
 *
 * Log levels:
 * - development: query, error, warn - verbose logging for debugging
 * - production: error only - minimal logging for performance
 */
export const prisma = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

/**
 * Type export for Fastify decorator
 */
export type PrismaClientType = typeof prisma;
