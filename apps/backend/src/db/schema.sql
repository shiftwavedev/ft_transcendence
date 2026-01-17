-- ft_transcendence Database Schema
-- This is the canonical source of truth for the database structure.
-- 
-- Note: Prisma is used only for visualization (npx prisma studio).
-- Queries are performed using better-sqlite3 directly.

-- Users table: stores registered users
CREATE TABLE IF NOT EXISTS Users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    firstname TEXT NOT NULL,
    lastname TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    avatar TEXT  -- Filename like "123.webp", NULL = use default
);

-- RefreshSessions table: manages JWT refresh token sessions
CREATE TABLE IF NOT EXISTS RefreshSessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    jti TEXT NOT NULL UNIQUE,        -- JWT ID for token identification
    tokenHash TEXT NOT NULL UNIQUE,  -- SHA-256 hash of the refresh token
    expiresAtMs INTEGER NOT NULL,    -- Expiration timestamp in milliseconds
    createdAtMs INTEGER NOT NULL,    -- Creation timestamp in milliseconds
    revokedAtMs INTEGER,             -- Revocation timestamp (NULL = active)
    userAgent TEXT,                  -- User-Agent header for session tracking
    FOREIGN KEY (userId) REFERENCES Users(id)
);

-- UserConsents table: GDPR consent tracking
CREATE TABLE IF NOT EXISTS UserConsents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    consentGiven INTEGER NOT NULL,   -- 1 = true, 0 = false
    consentDate INTEGER NOT NULL,    -- Consent timestamp in milliseconds
    FOREIGN KEY (userId) REFERENCES Users(id)
);

-- ============================================================================
-- MIGRATIONS: Add columns to existing tables (safe to run multiple times)
-- ============================================================================

-- Add avatar column if it doesn't exist (for existing databases)
-- SQLite doesn't have IF NOT EXISTS for ALTER TABLE, so we handle this in init.ts

