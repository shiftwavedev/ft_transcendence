/**
 * @file Database initialization module
 *
 * Centralizes database schema creation and initialization.
 * Uses schema.sql as the canonical source of truth.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import type { Database } from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Initialize the database schema by running all CREATE TABLE statements.
 *
 * @param db - The better-sqlite3 database instance
 * @throws Error if schema file cannot be read or SQL execution fails
 */
export function initializeDatabase(db: Database): void {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');

  // Remove all SQL comments (-- style)
  const cleanedSchema = schema
    .split('\n')
    .map((line) => {
      const commentIndex = line.indexOf('--');
      return commentIndex >= 0 ? line.substring(0, commentIndex) : line;
    })
    .join('\n');

  // Split by semicolon and filter out empty statements
  const statements = cleanedSchema
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const statement of statements) {
    db.prepare(statement).run();
  }
}

// Re-export types for convenience
export * from './types.js';
