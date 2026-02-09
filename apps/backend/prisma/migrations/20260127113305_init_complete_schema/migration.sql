-- CreateTable
CREATE TABLE "Users" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "firstname" TEXT NOT NULL,
    "lastname" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "avatar" TEXT
);

-- CreateTable
CREATE TABLE "RefreshSessions" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "jti" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAtMs" INTEGER NOT NULL,
    "createdAtMs" INTEGER NOT NULL,
    "revokedAtMs" INTEGER,
    "userAgent" TEXT,
    CONSTRAINT "RefreshSessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

-- CreateTable
CREATE TABLE "UserConsents" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "consentGiven" INTEGER NOT NULL,
    "consentDate" INTEGER NOT NULL,
    CONSTRAINT "UserConsents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

-- CreateTable
CREATE TABLE "LoginAttempts" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "username" TEXT NOT NULL,
    "ipAddress" TEXT,
    "attemptedAtMs" INTEGER NOT NULL,
    "successful" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "Friendships" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "requesterId" INTEGER NOT NULL,
    "addresseeId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAtMs" INTEGER NOT NULL,
    "updatedAtMs" INTEGER,
    CONSTRAINT "Friendships_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "Users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT "Friendships_addresseeId_fkey" FOREIGN KEY ("addresseeId") REFERENCES "Users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

-- CreateTable
CREATE TABLE "Messages" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "senderId" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "createdAtMs" INTEGER NOT NULL,
    CONSTRAINT "Messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "Users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

-- CreateIndex
Pragma writable_schema=1;
CREATE UNIQUE INDEX "sqlite_autoindex_Users_1" ON "Users"("username");
Pragma writable_schema=0;

-- CreateIndex
Pragma writable_schema=1;
CREATE UNIQUE INDEX "sqlite_autoindex_Users_2" ON "Users"("email");
Pragma writable_schema=0;

-- CreateIndex
Pragma writable_schema=1;
CREATE UNIQUE INDEX "sqlite_autoindex_RefreshSessions_1" ON "RefreshSessions"("jti");
Pragma writable_schema=0;

-- CreateIndex
Pragma writable_schema=1;
CREATE UNIQUE INDEX "sqlite_autoindex_RefreshSessions_2" ON "RefreshSessions"("tokenHash");
Pragma writable_schema=0;

-- CreateIndex
CREATE INDEX "idx_login_attempts_username_time" ON "LoginAttempts"("username", "attemptedAtMs");

-- CreateIndex
CREATE INDEX "idx_friendships_users" ON "Friendships"("requesterId", "addresseeId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Friendships_requesterId_addresseeId_key" ON "Friendships"("requesterId", "addresseeId");

-- CreateIndex
CREATE INDEX "idx_messages_created" ON "Messages"("createdAtMs" DESC);
