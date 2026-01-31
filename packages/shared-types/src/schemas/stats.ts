import { z } from 'zod';

// Validates the shape of player statistics data from backend
export const PlayerStatsSchema = z.object({
  userId: z.number(),
  username: z.string(),
  gamesPlayed: z.number(),
  gamesWon: z.number(),
  gamesLost: z.number(),
  gamesDraw: z.number(),
  lastPlayedAtMs: z.number(),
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

export const statResponseSchema = z.object({
  statusCode: z.literal(200),
  data: PlayerStatsSchema,
});

export const matchHistoryResponseSchema = z.object({
  statusCode: z.literal(200),
  data: z.array(MatchHistoryEntrySchema),
});
