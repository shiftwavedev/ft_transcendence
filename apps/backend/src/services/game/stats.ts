//import type { PrismaClient } from '@prisma/client';
import type { PrismaClient } from '../../generated/prisma/client.js';

export interface PlayerStats {
  userId: number;
  username: string;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  gamesDraw: number;
  winStreak: number;
  bestWinStreak: number;
  lastPlayedAtMs: number | null;
}

export interface MatchHistoryEntry {
  gameId: number;
  roomName: string;
  mode: '1v1' | '1v1v1';
  result: 'win' | 'loss' | 'draw';
  opponentUsername: string;
  playedAtMs: number;
}

// ============================================================================
// StatsService Class: Encapsulates all stats operations
// ============================================================================
export class StatsService {
  constructor(private prismaClient: PrismaClient) {}

  // --------------------------------------------------------------------------
  // Get or Create Player Stats
  // --------------------------------------------------------------------------
  // Ensures every user has a PlayerStats entry
  // Called: When a user finishes their first game
  async getOrCreatePlayerStats(userId: number): Promise<PlayerStats> {
    const stats = await this.prismaClient.playerStats.upsert({
      where: { userId },
      create: {
        userId,
        gamesPlayed: 0,
        gamesWon: 0,
        gamesLost: 0,
        gamesDraw: 0,
        winStreak: 0,
        bestWinStreak: 0,
        lastPlayedAtMs: null,
      },
      update: {},
      include: {
        user: {
          select: { username: true },
        },
      },
    });

    return {
      userId: stats.userId,
      username: stats.user.username,
      gamesPlayed: stats.gamesPlayed,
      gamesWon: stats.gamesWon,
      gamesLost: stats.gamesLost,
      gamesDraw: stats.gamesDraw,
      winStreak: stats.winStreak,
      bestWinStreak: stats.bestWinStreak,
      lastPlayedAtMs: stats.lastPlayedAtMs,
    };
  }

  // --------------------------------------------------------------------------
  // Update Stats After Game Completion
  // --------------------------------------------------------------------------
  // Called: When a game finishes (from game service)
  // Updates win/loss/draw counters and last played timestamp
  async updateStatsAfterGame(userId: number, result: 'win' | 'loss' | 'draw'): Promise<void> {
    const now = Date.now();

    await this.prismaClient.playerStats.upsert({
      where: { userId },
      create: {
        userId,
        gamesPlayed: 1,
        gamesWon: result === 'win' ? 1 : 0,
        gamesLost: result === 'loss' ? 1 : 0,
        gamesDraw: result === 'draw' ? 1 : 0,
        winStreak: result === 'win' ? 1 : 0,
        bestWinStreak: result === 'win' ? 1 : 0,
        lastPlayedAtMs: now,
      },
      update: {
        gamesPlayed: { increment: 1 },
        gamesWon: result === 'win' ? { increment: 1 } : undefined,
        gamesLost: result === 'loss' ? { increment: 1 } : undefined,
        gamesDraw: result === 'draw' ? { increment: 1 } : undefined,
        winStreak: result === 'win' ? { increment: 1 } : 0,
        lastPlayedAtMs: now,
      },
    });

    // Update bestWinStreak if current streak is higher
    if (result === 'win') {
      const stats = await this.prismaClient.playerStats.findUnique({
        where: { userId },
        select: { winStreak: true, bestWinStreak: true },
      });
      if (stats && stats.winStreak > stats.bestWinStreak) {
        await this.prismaClient.playerStats.update({
          where: { userId },
          data: { bestWinStreak: stats.winStreak },
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // Get Match History for a User
  // --------------------------------------------------------------------------
  // Returns: Last N matches for a specific user with results and opponents
  async getMatchHistory(userId: number, limit: number = 20): Promise<MatchHistoryEntry[]> {
    const games = await this.prismaClient.games.findMany({
      where: {
        status: 'finished',
        players: {
          some: { userId },
        },
      },
      orderBy: { endedAtMs: 'desc' },
      take: limit,
      select: {
        id: true,
        roomName: true,
        mode: true,
        winnerId: true,
        endedAtMs: true,
        players: {
          select: {
            userId: true,
            user: {
              select: { username: true },
            },
          },
        },
      },
    });

    return games.map((game) => {
      let result: 'win' | 'loss' | 'draw';
      if (game.winnerId === null) {
        result = 'draw';
      } else if (game.winnerId === userId) {
        result = 'win';
      } else {
        result = 'loss';
      }

      const opponent = game.players.find((p) => p.userId !== userId);
      const opponentUsername = opponent ? opponent.user.username : 'Unknown';

      return {
        gameId: game.id,
        roomName: game.roomName,
        mode: game.mode as '1v1' | '1v1v1',
        result,
        opponentUsername,
        playedAtMs: game.endedAtMs ?? 0,
      };
    });
  }
}
