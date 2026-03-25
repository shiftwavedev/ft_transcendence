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
  score: z.number(),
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

/**
 * Schéma pour la création d'une partie
 */
export const createGameSchema = z.object({
  mode: z.enum(['1v1', '1v1v1']),
  visibility: z.enum(['public', 'private']),
  roomName: z.string().trim().min(1).max(50),
});

export type CreateGame = z.infer<typeof createGameSchema>;

/**
 * Schéma pour la réponse de création d'une partie
 */
export const createGameResponseSchema = z.object({
  statusCode: z.number(),
  data: z.object({
    roomId: z.string(),
    mode: z.enum(['1v1', '1v1v1']),
    visibility: z.enum(['public', 'private']),
    roomName: z.string(),
  }),
});

export type CreateGameResponse = z.infer<typeof createGameResponseSchema>;

/**
 * Schema for an available game room
 */
export const availableRoomSchema = z.object({
  roomId: z.string(),
  mode: z.enum(['1v1', '1v1v1']),
  players: z.number(),
  maxPlayers: z.number(),
  visibility: z.enum(['public', 'private']),
  roomName: z.string(),
});

export type AvailableRoom = z.infer<typeof availableRoomSchema>;

/**
 * Schema for available rooms list response
 */
export const availableRoomsResponseSchema = z.object({
  statusCode: z.number(),
  data: z.object({
    rooms: z.array(availableRoomSchema),
  }),
});

export type AvailableRoomsResponse = z.infer<typeof availableRoomsResponseSchema>;

/**
 * Schéma pour valider les messages envoyés par les clients WebSocket
 * Utilise discriminatedUnion sur le champ 'type' pour typage précis
 */
export const gameClientMessageSchema = z.discriminatedUnion('type', [
  // Message: Jouer un coup
  z.object({
    type: z.literal('move'),
    payload: z.object({
      row: z.number().int().min(0).max(3),
      col: z.number().int().min(0).max(3),
    }),
  }),
  // Message: Quitter la partie
  z.object({
    type: z.literal('leave'),
  }),
]);

export type GameClientMessage = z.infer<typeof gameClientMessageSchema>;
