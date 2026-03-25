import { z } from 'zod';

// Validates the shape of player statistics data from backend
export const PlayerStatsSchema = z.object({
  userId: z.number(),
  username: z.string(),
  gamesPlayed: z.number(),
  gamesWon: z.number(),
  gamesLost: z.number(),
  gamesDraw: z.number(),
  winStreak: z.number(),
  bestWinStreak: z.number(),
  lastPlayedAtMs: z.number().nullable(),
  winRate: z.number(), // Calculated by backend: (gamesWon / gamesPlayed) * 100
});

export type PlayerStats = z.infer<typeof PlayerStatsSchema>;

export const MatchHistoryEntrySchema = z.object({
  gameId: z.number(),
  roomName: z.string(),
  mode: z.enum(['1v1', '1v1v1']),
  result: z.enum(['win', 'loss', 'draw']),
  opponentUsername: z.string(),
  playedAtMs: z.number(),
});

export type MatchHistoryEntry = z.infer<typeof MatchHistoryEntrySchema>;

export const statsResponseSchema = z.object({
  statusCode: z.literal(200),
  data: PlayerStatsSchema,
});

export const matchHistoryResponseSchema = z.object({
  statusCode: z.literal(200),
  data: z.object({
    history: z.array(MatchHistoryEntrySchema),
  }),
});

export const friendsLeaderboardEntrySchema = z.object({
  userId: z.number(),
  username: z.string(),
  avatarUrl: z.string(),
  gamesPlayed: z.number(),
  gamesWon: z.number(),
  winRate: z.number(),
});

export type FriendsLeaderboardEntry = z.infer<typeof friendsLeaderboardEntrySchema>;

export const friendsLeaderboardResponseSchema = z.object({
  statusCode: z.literal(200),
  data: z.array(friendsLeaderboardEntrySchema),
});

export type FriendsLeaderboardResponse = z.infer<typeof friendsLeaderboardResponseSchema>;
