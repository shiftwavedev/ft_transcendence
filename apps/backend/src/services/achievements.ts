import type { PrismaClient } from '@prisma/client';

// ============================================================================
// Achievement Definitions
// ============================================================================

export interface AchievementDefinition {
  key: string;
  name: string;
  description: string;
  icon: string;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    key: 'first_win',
    name: 'First Win',
    description: 'Win your first game.',
    icon: '🏆',
  },
  {
    key: 'ten_games',
    name: 'Getting Started',
    description: 'Play 10 games.',
    icon: '🎮',
  },
  {
    key: 'fifty_games',
    name: 'Veteran',
    description: 'Play 50 games.',
    icon: '🎖️',
  },
  {
    key: 'streak_3',
    name: 'On Fire',
    description: 'Reach a win streak of 3.',
    icon: '🔥',
  },
  {
    key: 'streak_5',
    name: 'Unstoppable',
    description: 'Reach a win streak of 5.',
    icon: '⚡',
  },
  {
    key: 'draw_5',
    name: 'Draw Master',
    description: 'Finish 5 games in a draw.',
    icon: '🤝',
  },
  {
    key: 'first_friend',
    name: 'Friendly',
    description: 'Add your first friend.',
    icon: '👋',
  },
  {
    key: 'popular',
    name: 'Popular',
    description: 'Have 5 friends.',
    icon: '🌟',
  },
  {
    key: 'speed_demon',
    name: 'Speed Demon',
    description: 'Win a game in under 60 seconds.',
    icon: '⚡',
  },
  {
    key: 'three_company',
    name: "Three's Company",
    description: 'Play a 1v1v1 game.',
    icon: '👥',
  },
];

// ============================================================================
// Check and unlock achievements for a user
// ============================================================================

/**
 * @brief Check all achievement conditions for a user and unlock any newly earned ones.
 * @param userId - The user to check achievements for
 * @param prisma - Prisma client instance
 * @returns Array of newly unlocked achievement keys
 */
export async function checkAndUnlock(userId: number, prisma: PrismaClient): Promise<string[]> {
  const now = Date.now();

  // Fetch current unlocked achievements
  const unlocked = await prisma.userAchievements.findMany({
    where: { userId },
    select: { achievementKey: true },
  });
  const unlockedKeys = new Set(unlocked.map((a) => a.achievementKey));

  // Fetch stats
  const stats = await prisma.playerStats.findUnique({ where: { userId } });

  // Fetch accepted friends count
  const friendsCount = await prisma.friendships.count({
    where: {
      OR: [
        { requesterId: userId, status: 'accepted' },
        { addresseeId: userId, status: 'accepted' },
      ],
    },
  });

  // Fetch last finished game for speed/mode checks
  const lastGame = await prisma.games.findFirst({
    where: {
      status: 'finished',
      players: { some: { userId } },
    },
    orderBy: { endedAtMs: 'desc' },
    select: {
      mode: true,
      startedAtMs: true,
      endedAtMs: true,
      winnerId: true,
    },
  });

  // Evaluate conditions
  const newKeys: string[] = [];

  const check = (key: string, condition: boolean) => {
    if (condition && !unlockedKeys.has(key)) {
      newKeys.push(key);
    }
  };

  check('first_win', (stats?.gamesWon ?? 0) >= 1);
  check('ten_games', (stats?.gamesPlayed ?? 0) >= 10);
  check('fifty_games', (stats?.gamesPlayed ?? 0) >= 50);
  check('streak_3', (stats?.bestWinStreak ?? 0) >= 3);
  check('streak_5', (stats?.bestWinStreak ?? 0) >= 5);
  check('draw_5', (stats?.gamesDraw ?? 0) >= 5);
  check('first_friend', friendsCount >= 1);
  check('popular', friendsCount >= 5);

  if (lastGame) {
    const duration =
      lastGame.startedAtMs && lastGame.endedAtMs ? lastGame.endedAtMs - lastGame.startedAtMs : null;
    check('speed_demon', duration !== null && duration < 60_000 && lastGame.winnerId === userId);
    check('three_company', lastGame.mode === '1v1v1');
  }

  // Persist newly unlocked achievements
  if (newKeys.length > 0) {
    await prisma.userAchievements.createMany({
      data: newKeys.map((key) => ({
        userId,
        achievementKey: key,
        unlockedAtMs: now,
      })),
      skipDuplicates: true,
    });
  }

  return newKeys;
}
