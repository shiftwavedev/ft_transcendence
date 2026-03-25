import { z } from 'zod';

/**
 * Global platform overview KPIs (admin only)
 */
export const adminOverviewSchema = z.object({
  totalUsers: z.number(),
  totalGames: z.number(),
  finishedGames: z.number(),
  activeGames: z.number(),
  totalMessages: z.number(),
  activeSessions: z.number(),
});

export type AdminOverview = z.infer<typeof adminOverviewSchema>;

/**
 * A single time-series data point (day → count)
 */
export const timeSeriesPointSchema = z.object({
  date: z.string(), // 'YYYY-MM-DD'
  count: z.number(),
});

export type TimeSeriesPoint = z.infer<typeof timeSeriesPointSchema>;

/**
 * Game mode distribution
 */
export const modeSplitSchema = z.object({
  mode: z.string(),
  count: z.number(),
});

export type ModeSplit = z.infer<typeof modeSplitSchema>;

/**
 * Top player entry for the leaderboard
 */
export const topPlayerSchema = z.object({
  userId: z.number(),
  username: z.string(),
  avatarUrl: z.string(),
  gamesPlayed: z.number(),
  gamesWon: z.number(),
  winRate: z.number(),
});

export type TopPlayer = z.infer<typeof topPlayerSchema>;

/**
 * A single admin game entry (paginated list)
 */
export const adminGameEntrySchema = z.object({
  id: z.number(),
  roomName: z.string(),
  mode: z.string(),
  status: z.string(),
  visibility: z.string(),
  createdAtMs: z.number(),
  startedAtMs: z.number().nullable(),
  endedAtMs: z.number().nullable(),
  players: z.array(
    z.object({
      userId: z.number(),
      username: z.string(),
      symbol: z.string(),
    })
  ),
  winnerUsername: z.string().nullable(),
});

export type AdminGameEntry = z.infer<typeof adminGameEntrySchema>;

/**
 * Admin user entry (paginated list)
 */
export const adminUserEntrySchema = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string(),
  firstname: z.string(),
  lastname: z.string(),
  role: z.string(),
  avatarUrl: z.string(),
  gamesPlayed: z.number(),
});

export type AdminUserEntry = z.infer<typeof adminUserEntrySchema>;

/**
 * Body for editing a user (admin)
 */
export const adminEditUserBodySchema = z.object({
  username: z.string().trim().min(3).max(20).optional(),
  email: z.string().trim().email().optional(),
  firstname: z.string().trim().min(1).max(50).optional(),
  lastname: z.string().trim().min(1).max(50).optional(),
  role: z.enum(['user', 'admin']).optional(),
});

export type AdminEditUserBody = z.infer<typeof adminEditUserBodySchema>;

/**
 * Response for admin edit/delete user
 */
export const adminEditUserResponseSchema = z.object({
  statusCode: z.literal(200),
  data: z.object({
    id: z.number(),
    username: z.string(),
    email: z.string(),
    firstname: z.string(),
    lastname: z.string(),
    role: z.string(),
  }),
});

export const adminDeleteUserResponseSchema = z.object({
  statusCode: z.literal(200),
  message: z.string(),
});
