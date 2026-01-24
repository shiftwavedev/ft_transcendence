import { z } from 'zod';

// Types simples
export const playerSymbolSchema = z.enum(['X', 'O', 'Y']);
export type PlayerSymbol = z.infer<typeof playerSymbolSchema>;

export const cellValueSchema = playerSymbolSchema.nullable();
export type CellValue = z.infer<typeof cellValueSchema>;

export const gameStatusSchema = z.enum(['waiting', 'playing', 'finished', 'abandoned']);
export type GameStatus = z.infer<typeof gameStatusSchema>;

// PlayerInfo
export const playerInfoSchema = z.object({
  userId: z.number(),
  username: z.string(),
  symbol: playerSymbolSchema,
  connected: z.boolean(),
});
export type PlayerInfo = z.infer<typeof playerInfoSchema>;

// GameMove
export const gameMoveSchema = z.object({
  playerId: z.number(),
  row: z.number(),
  col: z.number(),
  timestamp: z.number(),
});
export type GameMove = z.infer<typeof gameMoveSchema>;

// GameState (le plus complexe)
export const gameStateSchema = z.object({
  board: z.array(z.array(cellValueSchema)),
  currentPlayer: z.number(),
  players: z.array(playerInfoSchema),
  status: gameStatusSchema,
  winner: z.number().nullable(),
  winningLine: z.array(z.tuple([z.number(), z.number()])).nullable(),
  moveHistory: z.array(gameMoveSchema),
  createdAt: z.number(),
  lastMoveAt: z.number(),
});
export type GameState = z.infer<typeof gameStateSchema>;
