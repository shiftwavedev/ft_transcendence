import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import type { PrismaClient } from '../../src/generated/prisma/client.js';

/**
 * @brief Creates test database schema using Prisma migrations
 * @param prisma - PrismaClient instance connected to test database
 * @returns Promise that resolves when schema is created
 * @throws {Error} If migration file cannot be read or executed
 * @security Uses raw SQL from trusted migration files only
 * @since 2026-01-28
 *
 * Single source of truth: Uses Prisma migration SQL to ensure test schema
 * matches production schema exactly. This prevents schema drift between
 * test and production environments.
 */
export async function createTestDatabase(prisma: PrismaClient): Promise<void> {
  // Enable foreign key constraints first (required for SQLite)
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON');

  // Read all migration SQL files in chronological order
  const migrationsDir = join(process.cwd(), 'prisma', 'migrations');
  const migrationFolders = await readdir(migrationsDir);

  // Filter and sort migration folders (exclude migration_lock.toml)
  const sortedMigrations = migrationFolders.filter((folder) => folder.match(/^\d{14}_/)).sort();

  // Execute each migration in order
  for (const migrationFolder of sortedMigrations) {
    const migrationPath = join(migrationsDir, migrationFolder, 'migration.sql');
    const migrationSQL = await readFile(migrationPath, 'utf-8');

    // Split on semicolons and execute each statement separately
    const statements = migrationSQL
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const statement of statements) {
      await prisma.$executeRawUnsafe(statement);
    }
  }
}

/**
 * @brief Clears all data from test database while preserving schema
 * @param prisma - PrismaClient instance connected to test database
 * @returns Promise that resolves when all data is deleted
 * @since 2026-01-28
 *
 * Deletes data in reverse order of foreign key dependencies to avoid
 * constraint violations. This is faster than dropping and recreating
 * the entire database between tests.
 */
export async function clearTestDatabase(prisma: PrismaClient): Promise<void> {
  // Delete in reverse order of foreign key dependencies
  await prisma.messages.deleteMany({});
  await prisma.friendships.deleteMany({});
  await prisma.loginAttempts.deleteMany({});
  await prisma.refreshSessions.deleteMany({});
  await prisma.userConsents.deleteMany({});
  await prisma.users.deleteMany({});
}
