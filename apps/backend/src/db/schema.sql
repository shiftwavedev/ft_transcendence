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


-- ============================================================================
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


-- ============================================================================
-- GAME TABLES
-- ============================================================================



CREATE TABLE IF NOT EXISTS Games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roomId TEXT UNIQUE NOT NULL,
    roomName TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('1v1', '1v1v1')),
    visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
    status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'finished', 'abandoned')),
    winnerId INTEGER REFERENCES Users(id),
    boardState TEXT,  -- JSON du board final
    createdAtMs INTEGER NOT NULL,
    startedAtMs INTEGER,
    endedAtMs INTEGER,
    UNIQUE(roomId, roomName) 
);

-- Table des joueurs par partie
CREATE TABLE IF NOT EXISTS GamePlayers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gameId INTEGER NOT NULL REFERENCES Games(id) ON DELETE CASCADE,
    userId INTEGER NOT NULL REFERENCES Users(id),
    symbol TEXT NOT NULL CHECK (symbol IN ('X', 'O', 'Y')),
    joinedAtMs INTEGER NOT NULL,
    UNIQUE(gameId, userId),
    UNIQUE(gameId, symbol)
);

-- Table de l'historique des coups
CREATE TABLE IF NOT EXISTS GameMoves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gameId INTEGER NOT NULL REFERENCES Games(id) ON DELETE CASCADE,
    playerId INTEGER NOT NULL REFERENCES Users(id),
    moveNumber INTEGER NOT NULL,
    row INTEGER NOT NULL,
    col INTEGER NOT NULL,
    timestamp INTEGER NOT NULL,
    UNIQUE(gameId, moveNumber)
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_games_status ON Games(status);
CREATE INDEX IF NOT EXISTS idx_games_created ON Games(createdAtMs DESC);
CREATE INDEX IF NOT EXISTS idx_gameplayers_user ON GamePlayers(userId);
CREATE INDEX IF NOT EXISTS idx_gamemoves_game ON GameMoves(gameId);

-- Table des statistiques joueurs
CREATE TABLE IF NOT EXISTS PlayerStats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER UNIQUE NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    gamesPlayed INTEGER NOT NULL DEFAULT 0,
    gamesWon INTEGER NOT NULL DEFAULT 0,
    gamesLost INTEGER NOT NULL DEFAULT 0,
    gamesDraw INTEGER NOT NULL DEFAULT 0,
    winStreak INTEGER NOT NULL DEFAULT 0,
    bestWinStreak INTEGER NOT NULL DEFAULT 0,
    lastPlayedAtMs INTEGER,
    eloRating INTEGER NOT NULL DEFAULT 1200,
    peakEloRating INTEGER NOT NULL DEFAULT 1200,
    level INTEGER NOT NULL DEFAULT 1,
    experience INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_playerstats_elo ON PlayerStats(eloRating DESC);