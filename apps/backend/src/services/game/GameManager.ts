import { randomUUID } from 'crypto';

import type { WebSocket } from '@fastify/websocket';
import type { Database } from 'better-sqlite3';

import { GameRoom } from './GameRoom.js';
import type { GameMode } from './GameRoom.js';

/**
 * GameManager - Singleton managing all game rooms
 *
 * Responsibilities:
 * - Create new rooms with unique IDs
 * - Retrieve existing rooms
 * - Manage player addition/removal in rooms
 * - Clean up empty rooms
 * - List available rooms for lobby
 * - Persist game data to database
 */
export class GameManager {
  private static instance: GameManager;
  private rooms: Map<string, GameRoom> = new Map();
  private db: Database | null = null;

  private constructor() {}

  /**
   * Initialize database reference
   * @param db - better-sqlite3 database instance
   */
  setDatabase(db: Database): void {
    this.db = db;
  }

  /**
   * Get database reference
   * @returns Database instance or null
   */
  getDatabase(): Database | null {
    return this.db;
  }

  /**
   * Get singleton instance
   * @returns The GameManager singleton instance
   */
  static getInstance(): GameManager {
    if (!GameManager.instance) {
      GameManager.instance = new GameManager();
    }
    return GameManager.instance;
  }

  /**
   * Get existing room by name
   * @param roomName - Room name
   * @returns GameRoom or undefined if not found
   */
  getRoomByName(roomName: string): GameRoom | undefined {
    for (const room of this.rooms.values()) {
      if (room.getRoomName() === roomName) {
        return room;
      }
    }
    return undefined;
  }

  /**
   * Check if player can reconnect to a room by roomName
   *
   * @param roomName - Room name
   * @param userId - Player ID
   * @returns roomId if player can reconnect, null otherwise
   */
  canPlayerReconnect(roomName: string, userId: number): string | null {
    if (!this.db) return null;

    const gameRow = this.db
      .prepare(
        `SELECT g.id, g.roomId FROM Games g
         INNER JOIN GamePlayers gp ON gp.gameId = g.id
         WHERE g.roomName = ? AND g.status IN ('waiting', 'playing') AND gp.userId = ?
         ORDER BY g.createdAtMs DESC LIMIT 1`
      )
      .get(roomName, userId) as { id: number; roomId: string } | undefined;

    if (!gameRow) return null;

    if (!this.rooms.has(gameRow.roomId)) return null;

    return gameRow.roomId;
  }

  /**
   * Create a new game room
   *
   * @param mode - Game mode ('1v1' or '1v1v1')
   * @param creatorId - Creator user ID
   * @param visibility - Room visibility ('public' or 'private')
   * @param roomName - Room name
   * @returns Newly created GameRoom
   * @throws Error if name is already taken (public rooms only)
   */
  createRoom(
    mode: GameMode,
    creatorId: number,
    visibility: 'public' | 'private',
    roomName: string
  ): GameRoom {
    if (visibility === 'public') {
      const existingRoom = this.getRoomByName(roomName);
      if (existingRoom && existingRoom.getVisibility() === 'public') {
        throw new Error('Room name already taken');
      }

      if (this.db) {
        const existingGame = this.db
          .prepare(
            `SELECT id FROM Games
             WHERE roomName = ? AND visibility = 'public' AND status IN ('waiting', 'playing')
             LIMIT 1`
          )
          .get(roomName) as { id: number } | undefined;

        if (existingGame) {
          throw new Error('Room name already taken');
        }
      }
    }

    const roomId = randomUUID().slice(0, 8).toUpperCase();
    const createdAtMs = Date.now();

    if (this.db) {
      try {
        this.db
          .prepare(
            `INSERT INTO Games (roomId, roomName, mode, visibility, status, createdAtMs)
             VALUES (?, ?, ?, ?, 'waiting', ?)`
          )
          .run(roomId, roomName, mode, visibility, createdAtMs);
      } catch (error: unknown) {
        if (
          visibility === 'public' &&
          error &&
          typeof error === 'object' &&
          'code' in error &&
          error.code === 'SQLITE_CONSTRAINT'
        ) {
          throw new Error('Room name already taken');
        }
        throw error;
      }
    }

    const room = new GameRoom(roomId, mode, creatorId, visibility, roomName, this.db, () =>
      this.deleteRoom(roomId)
    );

    this.rooms.set(roomId, room);

    return room;
  }

  /**
   * Get existing room by ID
   * @param roomId - Room ID
   * @returns GameRoom or undefined if not found
   */
  getRoom(roomId: string): GameRoom | undefined {
    return this.rooms.get(roomId);
  }

  /**
   * Add player to existing room
   *
   * @param roomId - Room ID
   * @param socket - Player's WebSocket connection
   * @param userId - Player ID
   * @param username - Player's display name
   * @returns true if added successfully, false otherwise
   */
  joinRoom(roomId: string, socket: WebSocket, userId: number, username: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    return room.addPlayer(socket, userId, username);
  }

  /**
   * Remove player from room
   *
   * @param roomId - Room ID
   * @param userId - Player ID
   */
  leaveRoom(roomId: string, userId: number): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.removePlayer(userId);

      if (room.getPlayerCount() === 0) {
        if (this.db) {
          try {
            this.db
              .prepare('UPDATE Games SET status = ? WHERE roomId = ?')
              .run('abandoned', roomId);
          } catch (error) {
            console.error('Failed to mark game as abandoned:', error);
          }
        }
        this.rooms.delete(roomId);
      }
    }
  }

  /**
   * List all available rooms waiting for players
   *
   * @param mode - Optional filter by game mode
   * @returns Array of available rooms with their info
   */
  getAvailableRooms(mode?: GameMode): {
    roomId: string;
    mode: GameMode;
    players: number;
    maxPlayers: number;
    visibility: 'public' | 'private';
    roomName: string;
  }[] {
    const available: {
      roomId: string;
      mode: GameMode;
      players: number;
      maxPlayers: number;
      visibility: 'public' | 'private';
      roomName: string;
    }[] = [];

    for (const [roomId, room] of this.rooms) {
      if (room.isWaitingForPlayers()) {
        if (!mode || room.mode === mode) {
          available.push({
            roomId,
            mode: room.mode,
            players: room.getPlayerCount(),
            maxPlayers: room.maxPlayers,
            visibility: room.getVisibility(),
            roomName: room.getRoomName(),
          });
        }
      }
    }

    return available;
  }

  /**
   * Delete room (used for cleanup)
   * @param roomId - Room ID to delete
   */
  deleteRoom(roomId: string): void {
    this.rooms.delete(roomId);
  }

  /**
   * Graceful shutdown: closes all WebSocket connections and marks games as abandoned
   * Called when the server is shutting down
   */
  shutdown(): void {
    for (const [, room] of this.rooms) {
      room.closeAllConnections();
    }

    if (this.db) {
      try {
        this.db
          .prepare("UPDATE Games SET status = 'abandoned' WHERE status IN ('waiting', 'playing')")
          .run();
      } catch (error) {
        console.error('Failed to mark games as abandoned during shutdown:', error);
      }
    }

    this.rooms.clear();
  }
}
