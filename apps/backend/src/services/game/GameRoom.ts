import type { WebSocket } from '@fastify/websocket';
import type { GameState } from '@ft-transcendence/shared-types';
import type { Database } from 'better-sqlite3';

import { GAME_RULES, GAME_TIMING, WS_CLOSE_CODE, WS_READY_STATE } from './constants.js';
import type { GameEngine } from './GameEngine.js';
import { TicTacToe2Players } from './TicTacToe2Players.js';
import { TicTacToe3Players } from './TicTacToe3Players.js';
export type GameMode = '1v1' | '1v1v1';

/**
 * Represents a player connected to a room
 */
interface ConnectedPlayer {
  socket: WebSocket;
  userId: number;
  username: string;
}

/**
 * GameRoom - Manages an individual game room
 *
 * Responsibilities:
 * - Manage connected players (add, remove)
 * - Broadcast messages to all players
 * - Communicate with game engine
 * - Start and end games
 */
export class GameRoom {
  public readonly roomId: string;
  public readonly mode: GameMode;
  public readonly maxPlayers: number;

  private engine: GameEngine | null = null;
  private players: Map<number, ConnectedPlayer> = new Map();
  private creatorId: number;
  private visibility: 'public' | 'private';
  private roomName: string;
  private db: Database | null = null;
  private moveNumber: number = 0;
  private onGameEnd: (() => void) | null = null;
  private isStarting: boolean = false;

  /**
   * Initialize a new game room
   *
   * @param roomId - Unique room identifier
   * @param mode - Game mode ('1v1' or '1v1v1')
   * @param creatorId - ID of the user who created the room
   * @param visibility - Room visibility ('public' or 'private')
   * @param roomName - Display name of the room
   * @param db - Database reference
   * @param onGameEnd - Callback invoked when game ends
   */
  constructor(
    roomId: string,
    mode: GameMode,
    creatorId: number,
    visibility: 'public' | 'private',
    roomName: string,
    db: Database | null = null,
    onGameEnd: (() => void) | null = null
  ) {
    this.roomId = roomId;
    this.mode = mode;
    this.maxPlayers = mode === '1v1' ? 2 : 3;
    this.creatorId = creatorId;
    this.visibility = visibility;
    this.roomName = roomName;
    this.db = db;
    this.onGameEnd = onGameEnd;
  }

  getCreatorId(): number {
    return this.creatorId;
  }

  getVisibility(): 'public' | 'private' {
    return this.visibility;
  }

  getRoomName(): string {
    return this.roomName;
  }

  /**
   * Retrieves player info from database to check if they were in the game
   *
   * @param userId - Player ID
   * @returns Player info or null if not found
   */
  private getPlayerFromDb(userId: number): { symbol: string } | null {
    if (!this.db) return null;

    const gameRow = this.db.prepare('SELECT id FROM Games WHERE roomId = ?').get(this.roomId) as
      | { id: number }
      | undefined;

    if (!gameRow) return null;

    const playerRow = this.db
      .prepare('SELECT symbol FROM GamePlayers WHERE gameId = ? AND userId = ?')
      .get(gameRow.id, userId) as { symbol: string } | undefined;

    return playerRow ?? null;
  }

  /**
   * Adds a player to the room or reconnects them if they were already in the game
   *
   * @param socket - Player's WebSocket connection
   * @param userId - Player ID
   * @param username - Player's display name
   * @returns true if added/reconnected successfully, false otherwise
   */
  addPlayer(socket: WebSocket, userId: number, username: string): boolean {
    if (this.players.has(userId)) return false;

    const existingPlayer = this.getPlayerFromDb(userId);
    if (existingPlayer) {
      this.players.set(userId, { socket, userId, username });

      if (this.engine) {
        const state = this.engine.getState();
        const player = state.players.find((p) => p.userId === userId);
        if (player) {
          player.connected = true;
        }
      } else {
        if (this.players.size === this.maxPlayers && !this.isStarting) {
          this.isStarting = true;
          this.startGame();
        }
      }
      return true;
    }

    if (this.players.size >= this.maxPlayers) return false;

    this.players.set(userId, { socket, userId, username });

    if (this.db) {
      const symbols = this.mode === '1v1' ? ['X', 'O'] : ['X', 'O', 'Y'];
      const playerIndex = this.players.size - 1;

      if (playerIndex >= symbols.length) {
        this.players.delete(userId);
        throw new Error('Too many players for game mode');
      }

      const symbol = symbols[playerIndex];
      const gameRow = this.db.prepare('SELECT id FROM Games WHERE roomId = ?').get(this.roomId) as
        | { id: number }
        | undefined;

      if (gameRow) {
        this.db
          .prepare(
            `INSERT INTO GamePlayers (gameId, userId, symbol, joinedAtMs)
             VALUES (?, ?, ?, ?)`
          )
          .run(gameRow.id, userId, symbol, Date.now());
      }
    }

    if (this.players.size === this.maxPlayers && !this.isStarting) {
      this.isStarting = true;
      this.startGame();
    }

    return true;
  }

  /**
   * Removes a player from the room and marks them as disconnected
   *
   * @param userId - ID of the player to remove
   */
  removePlayer(userId: number): void {
    this.players.delete(userId);

    if (this.engine) {
      const state = this.engine.getState();
      const player = state.players.find((p) => p.userId === userId);
      if (player) {
        player.connected = false;
      }
    }
  }

  /**
   * Starts the game once all players are present
   */
  private startGame(): void {
    if (this.engine) {
      this.isStarting = false;
      return;
    }

    const playerList = Array.from(this.players.values());

    if (this.mode === '1v1') {
      this.engine = new TicTacToe2Players(
        playerList[0]!.userId,
        playerList[0]!.username,
        playerList[1]!.userId,
        playerList[1]!.username
      );
    } else {
      this.engine = new TicTacToe3Players(
        playerList[0]!.userId,
        playerList[0]!.username,
        playerList[1]!.userId,
        playerList[1]!.username,
        playerList[2]!.userId,
        playerList[2]!.username
      );
    }

    if (this.db) {
      this.db
        .prepare(
          `UPDATE Games SET status = 'playing', startedAtMs = ?
           WHERE roomId = ?`
        )
        .run(Date.now(), this.roomId);
    }

    this.broadcastState('game_start');
    this.isStarting = false;
  }

  /**
   * Processes a player's move in the game
   *
   * Validates move coordinates, updates game state, persists to database,
   * checks for winners, handles round transitions, and updates player statistics.
   *
   * @param userId - ID of the player making the move
   * @param row - Row coordinate (0-2 for 3x3 board)
   * @param col - Column coordinate (0-2 for 3x3 board)
   */
  handleMove(userId: number, row: number, col: number): void {
    if (!this.engine) return;

    if (
      row < 0 ||
      row > GAME_RULES.MAX_BOARD_INDEX ||
      col < 0 ||
      col > GAME_RULES.MAX_BOARD_INDEX
    ) {
      const player = this.players.get(userId);
      if (player) {
        this.sendToPlayer(player.socket, {
          type: 'error',
          payload: { message: 'Invalid coordinates' },
        });
      }
      return;
    }

    try {
      const newState = this.engine.makeMove(userId, row, col);

      if (this.db) {
        this.moveNumber++;
        const gameRow = this.db
          .prepare('SELECT id FROM Games WHERE roomId = ?')
          .get(this.roomId) as { id: number } | undefined;

        if (gameRow) {
          this.db
            .prepare(
              `INSERT INTO GameMoves (gameId, playerId, moveNumber, row, col, timestamp)
               VALUES (?, ?, ?, ?, ?, ?)`
            )
            .run(gameRow.id, userId, this.moveNumber, row, col, Date.now());
        }
      }

      this.broadcastState('game_update', newState);

      if (this.engine.isGameOver()) {
        this.broadcastState('game_end', newState);

        if (this.db) {
          const winnerId = newState.winner;
          const now = Date.now();

          const gameRow = this.db
            .prepare('SELECT id FROM Games WHERE roomId = ?')
            .get(this.roomId) as { id: number } | undefined;

          if (gameRow) {
            const gamePlayers = this.db
              .prepare('SELECT userId FROM GamePlayers WHERE gameId = ?')
              .all(gameRow.id) as { userId: number }[];

            for (const { userId: playerId } of gamePlayers) {
              const existingStats = this.db
                .prepare('SELECT id FROM PlayerStats WHERE userId = ?')
                .get(playerId) as { id: number } | undefined;

              if (!existingStats) {
                this.db
                  .prepare(
                    `INSERT INTO PlayerStats (userId, gamesPlayed, gamesWon, gamesLost, gamesDraw, winStreak, bestWinStreak, lastPlayedAtMs)
                     VALUES (?, 0, 0, 0, 0, 0, 0, ?)`
                  )
                  .run(playerId, now);
              }

              if (winnerId === null) {
                this.db
                  .prepare(
                    `UPDATE PlayerStats SET
                       gamesPlayed = gamesPlayed + 1,
                       gamesDraw = gamesDraw + 1,
                       winStreak = 0,
                       lastPlayedAtMs = ?
                     WHERE userId = ?`
                  )
                  .run(now, playerId);
              } else if (winnerId === playerId) {
                this.db
                  .prepare(
                    `UPDATE PlayerStats SET
                       gamesPlayed = gamesPlayed + 1,
                       gamesWon = gamesWon + 1,
                       winStreak = winStreak + 1,
                       bestWinStreak = MAX(bestWinStreak, winStreak + 1),
                       lastPlayedAtMs = ?
                     WHERE userId = ?`
                  )
                  .run(now, playerId);
              } else {
                this.db
                  .prepare(
                    `UPDATE PlayerStats SET
                       gamesPlayed = gamesPlayed + 1,
                       gamesLost = gamesLost + 1,
                       winStreak = 0,
                       lastPlayedAtMs = ?
                     WHERE userId = ?`
                  )
                  .run(now, playerId);
              }
            }

            this.db.prepare('DELETE FROM Games WHERE id = ?').run(gameRow.id);
          }
        }

        if (this.onGameEnd) {
          this.onGameEnd();
        }
      } else if (newState.winner !== null || this.engine.isBoardFull()) {
        setTimeout(() => {
          if (this.engine && !this.engine.isGameOver()) {
            this.engine.startNextRound();
            this.broadcastState('game_update', this.engine.getState());
          }
        }, GAME_TIMING.ROUND_DELAY_MS);
      }
    } catch {
      const player = this.players.get(userId);
      if (player) {
        this.sendToPlayer(player.socket, {
          type: 'error',
          payload: { message: 'Invalid move' },
        });
      }
    }
  }

  /**
   * Gets the current game state
   *
   * @returns Current game state or null if game not started
   */
  getState(): GameState | null {
    return this.engine?.getState() ?? null;
  }

  getPlayerCount(): number {
    return this.players.size;
  }

  isWaitingForPlayers(): boolean {
    return this.players.size < this.maxPlayers;
  }

  /**
   * Broadcasts game state to all connected players
   *
   * @param eventType - Event type ('game_start', 'game_update', 'game_end')
   * @param state - Optional game state to broadcast (uses current state if not provided)
   */
  private broadcastState(eventType: string, state?: GameState): void {
    const message = {
      type: eventType,
      payload: {
        roomId: this.roomId,
        state: state ?? this.engine?.getState(),
      },
    };

    const data = JSON.stringify(message);
    for (const [, player] of this.players) {
      if (player.socket.readyState === WS_READY_STATE.OPEN) {
        player.socket.send(data);
      }
    }
  }

  /**
   * Broadcasts a custom message to all players
   *
   * @param message - Message object to send
   */
  broadcast(message: object): void {
    const data = JSON.stringify(message);
    for (const [, player] of this.players) {
      if (player.socket.readyState === WS_READY_STATE.OPEN) {
        player.socket.send(data);
      }
    }
  }

  /**
   * Sends a message to a specific player
   *
   * @param socket - Player's WebSocket connection
   * @param message - Message object to send
   */
  private sendToPlayer(socket: WebSocket, message: object): void {
    if (socket.readyState === WS_READY_STATE.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }

  /**
   * Closes all WebSocket connections in this room
   * Used during graceful shutdown
   */
  closeAllConnections(): void {
    for (const [, player] of this.players) {
      try {
        if (player.socket.readyState === WS_READY_STATE.OPEN) {
          player.socket.send(
            JSON.stringify({
              type: 'server_shutdown',
              payload: { message: 'Server is shutting down' },
            })
          );
          player.socket.close(WS_CLOSE_CODE.GOING_AWAY, 'Server shutdown');
        }
      } catch (error) {
        console.error('Error closing WebSocket connection:', error);
      }
    }
  }
}
