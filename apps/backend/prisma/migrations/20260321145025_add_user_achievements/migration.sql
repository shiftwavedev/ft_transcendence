-- CreateTable
CREATE TABLE "UserAchievements" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "achievementKey" TEXT NOT NULL,
    "unlockedAtMs" INTEGER NOT NULL,
    CONSTRAINT "UserAchievements_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

-- CreateIndex
CREATE INDEX "UserAchievements_userId_idx" ON "UserAchievements"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserAchievements_userId_achievementKey_key" ON "UserAchievements"("userId", "achievementKey");
