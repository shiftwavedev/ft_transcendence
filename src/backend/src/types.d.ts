/**
 * @file types.d.ts
 * @brief Type augmentation for Fastify with better-sqlite3 support
 *
 * @details
 * This file extends the FastifyInstance interface to add the `betterSqlite3` property
 * provided by the @punkish/fastify-better-sqlite3 plugin.
 *
 * @see https://www.typescriptlang.org/docs/handbook/declaration-merging.html#module-augmentation
 * @see declarations.d.ts
 *
 */

import { type Database } from 'better-sqlite3';

declare module 'fastify' {
  interface FastifyInstance {
    betterSqlite3: Database;
  }
}

export {};
