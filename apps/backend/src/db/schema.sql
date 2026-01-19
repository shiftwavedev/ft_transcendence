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
-- SECURITY TABLES
-- ============================================================================

-- LoginAttempts table: track login attempts for account lockout
CREATE TABLE IF NOT EXISTS LoginAttempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,           -- Username attempted (may not exist)
    ipAddress TEXT,                   -- IP address of the attempt
    attemptedAtMs INTEGER NOT NULL,   -- Timestamp in milliseconds
    successful INTEGER NOT NULL       -- 1 = success, 0 = failure
);

-- Create index for faster lockout queries
CREATE INDEX IF NOT EXISTS idx_login_attempts_username_time 
ON LoginAttempts(username, attemptedAtMs);

-- ============================================================================
-- SOCIAL TABLES
-- ============================================================================

-- Friendships table: stores friend relationships
-- status: 'pending' | 'accepted' | 'rejected'
CREATE TABLE IF NOT EXISTS Friendships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    requesterId INTEGER NOT NULL,       -- User who sent the request
    addresseeId INTEGER NOT NULL,       -- User who receives the request
    status TEXT NOT NULL DEFAULT 'pending',
    createdAtMs INTEGER NOT NULL,
    updatedAtMs INTEGER,
    FOREIGN KEY (requesterId) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (addresseeId) REFERENCES Users(id) ON DELETE CASCADE,
    UNIQUE(requesterId, addresseeId)    -- Prevent duplicate requests
);

-- Index for faster friend queries
CREATE INDEX IF NOT EXISTS idx_friendships_users 
ON Friendships(requesterId, addresseeId, status);
-- CHAT TABLES
-- ============================================================================

-- Messages table: stores chat messages
CREATE TABLE IF NOT EXISTS Messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    senderId INTEGER NOT NULL,         -- User who sent the message
    content TEXT NOT NULL,                 -- Message text
    createdAtMs INTEGER NOT NULL,      -- Timestamp in milliseconds
    FOREIGN KEY (senderId) REFERENCES Users(id) ON DELETE CASCADE,
    CHECK(length(content) <= 500)          -- Max message length
);

-- Index for faster message queries
CREATE INDEX IF NOT EXISTS idx_messages_created ON Messages(createdAtMs DESC);
