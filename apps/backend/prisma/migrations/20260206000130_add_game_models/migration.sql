-- CreateTable
CREATE TABLE "Games" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "roomId" TEXT NOT NULL,
    "roomName" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "status" TEXT NOT NULL DEFAULT 'waiting',
    "winnerId" INTEGER,
    "boardState" TEXT,
    "createdAtMs" INTEGER NOT NULL,
    "startedAtMs" INTEGER,
    "endedAtMs" INTEGER,
    CONSTRAINT "Games_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "Users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GamePlayers" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "symbol" TEXT NOT NULL,
    "joinedAtMs" INTEGER NOT NULL,
    CONSTRAINT "GamePlayers_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Games" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT "GamePlayers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GameMoves" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" INTEGER NOT NULL,
    "playerId" INTEGER NOT NULL,
    "moveNumber" INTEGER NOT NULL,
    "row" INTEGER NOT NULL,
    "col" INTEGER NOT NULL,
    "timestamp" INTEGER NOT NULL,
    CONSTRAINT "GameMoves_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Games" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT "GameMoves_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlayerStats" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "gamesPlayed" INTEGER NOT NULL DEFAULT 0,
    "gamesWon" INTEGER NOT NULL DEFAULT 0,
    "gamesLost" INTEGER NOT NULL DEFAULT 0,
    "gamesDraw" INTEGER NOT NULL DEFAULT 0,
    "winStreak" INTEGER NOT NULL DEFAULT 0,
    "bestWinStreak" INTEGER NOT NULL DEFAULT 0,
    "lastPlayedAtMs" INTEGER,
    CONSTRAINT "PlayerStats_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

-- CreateIndex
CREATE UNIQUE INDEX "Games_roomId_key" ON "Games"("roomId");

-- CreateIndex
CREATE INDEX "Games_status_idx" ON "Games"("status");

-- CreateIndex
CREATE INDEX "Games_createdAtMs_idx" ON "Games"("createdAtMs" DESC);

-- CreateIndex
CREATE INDEX "GamePlayers_userId_idx" ON "GamePlayers"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "GamePlayers_gameId_userId_key" ON "GamePlayers"("gameId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "GamePlayers_gameId_symbol_key" ON "GamePlayers"("gameId", "symbol");

-- CreateIndex
CREATE INDEX "GameMoves_gameId_idx" ON "GameMoves"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "GameMoves_gameId_moveNumber_key" ON "GameMoves"("gameId", "moveNumber");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerStats_userId_key" ON "PlayerStats"("userId");
