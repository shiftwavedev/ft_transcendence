/// <reference types="node" />
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Load DATABASE_URL from .env, fallback to default SQLite path
const databaseUrl = process.env.DATABASE_URL || 'file:./prisma/db.sqlite';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'npx tsx prisma/seed.ts',
  },
  datasource: {
    url: databaseUrl,
  },
});
