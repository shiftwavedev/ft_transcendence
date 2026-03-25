-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_GameMoves" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" INTEGER NOT NULL,
    "playerId" INTEGER NOT NULL,
    "moveNumber" INTEGER NOT NULL,
    "row" INTEGER NOT NULL,
    "col" INTEGER NOT NULL,
    "timestamp" INTEGER NOT NULL,
    CONSTRAINT "GameMoves_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Games" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT "GameMoves_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);
INSERT INTO "new_GameMoves" ("col", "gameId", "id", "moveNumber", "playerId", "row", "timestamp") SELECT "col", "gameId", "id", "moveNumber", "playerId", "row", "timestamp" FROM "GameMoves";
DROP TABLE "GameMoves";
ALTER TABLE "new_GameMoves" RENAME TO "GameMoves";
CREATE INDEX "GameMoves_gameId_idx" ON "GameMoves"("gameId");
CREATE UNIQUE INDEX "GameMoves_gameId_moveNumber_key" ON "GameMoves"("gameId", "moveNumber");
CREATE TABLE "new_GamePlayers" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "symbol" TEXT NOT NULL,
    "joinedAtMs" INTEGER NOT NULL,
    CONSTRAINT "GamePlayers_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Games" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT "GamePlayers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);
INSERT INTO "new_GamePlayers" ("gameId", "id", "joinedAtMs", "symbol", "userId") SELECT "gameId", "id", "joinedAtMs", "symbol", "userId" FROM "GamePlayers";
DROP TABLE "GamePlayers";
ALTER TABLE "new_GamePlayers" RENAME TO "GamePlayers";
CREATE INDEX "GamePlayers_userId_idx" ON "GamePlayers"("userId");
CREATE UNIQUE INDEX "GamePlayers_gameId_userId_key" ON "GamePlayers"("gameId", "userId");
CREATE UNIQUE INDEX "GamePlayers_gameId_symbol_key" ON "GamePlayers"("gameId", "symbol");
CREATE TABLE "new_Games" (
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
    CONSTRAINT "Games_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "Users" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
);
INSERT INTO "new_Games" ("boardState", "createdAtMs", "endedAtMs", "id", "mode", "roomId", "roomName", "startedAtMs", "status", "visibility", "winnerId") SELECT "boardState", "createdAtMs", "endedAtMs", "id", "mode", "roomId", "roomName", "startedAtMs", "status", "visibility", "winnerId" FROM "Games";
DROP TABLE "Games";
ALTER TABLE "new_Games" RENAME TO "Games";
CREATE UNIQUE INDEX "Games_roomId_key" ON "Games"("roomId");
CREATE INDEX "Games_status_idx" ON "Games"("status");
CREATE INDEX "Games_createdAtMs_idx" ON "Games"("createdAtMs" DESC);
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
