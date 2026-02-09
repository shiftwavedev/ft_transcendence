import type { WebSocket } from '@fastify/websocket';
import type { GameState } from '@ft-transcendence/shared-types';
import type { PrismaClient } from '@prisma/client';

export type GameMode = '1v1' | '1v1v1';
import { GAME_RULES, GAME_TIMING, WS_CLOSE_CODE, WS_READY_STATE } from './constants.js';
import type { GameEngine } from './GameEngine.js';
// import { StatsService } from './stats.js';
import { TicTacToe2Players } from './TicTacToe2Players.js';
import { TicTacToe3Players } from './TicTacToe3Players.js';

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
  private prisma: PrismaClient | null = null;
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
   * @param prisma - Prisma client reference
   * @param onGameEnd - Callback invoked when game ends
   */
  constructor(
    roomId: string,
    mode: GameMode,
    creatorId: number,
    visibility: 'public' | 'private',
    roomName: string,
    prisma: PrismaClient | null = null,
    onGameEnd: (() => void) | null = null
  ) {
    this.roomId = roomId;
    this.mode = mode;
    this.maxPlayers = mode === '1v1' ? 2 : 3;
    this.creatorId = creatorId;
    this.visibility = visibility;
    this.roomName = roomName;
    this.prisma = prisma;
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
  private async getPlayerFromDb(userId: number): Promise<{ symbol: string } | null> {
    if (!this.prisma) return null;

    const game = await this.prisma.games.findUnique({
      where: { roomId: this.roomId },
      select: { id: true },
    });

    if (!game) return null;

    const playerRow = await this.prisma.gamePlayers.findFirst({
      where: {
        gameId: game.id,
        userId: userId,
      },
      select: { symbol: true },
    });

    return playerRow;
  }

  /**
   * Adds a player to the room or reconnects them if they were already in the game
   *
   * @param socket - Player's WebSocket connection
   * @param userId - Player ID
   * @param username - Player's display name
   * @returns true if added/reconnected successfully, false otherwise
   */
  async addPlayer(socket: WebSocket, userId: number, username: string): Promise<boolean> {
    if (this.players.has(userId)) return false;

    const existingPlayer = await this.getPlayerFromDb(userId);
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

    if (this.prisma) {
      const symbols = this.mode === '1v1' ? ['X', 'O'] : ['X', 'O', 'Y'];
      const playerIndex = this.players.size - 1;

      if (playerIndex >= symbols.length) {
        this.players.delete(userId);
        throw new Error('Too many players for game mode');
      }

      const symbol = symbols[playerIndex]!;
      const game = await this.prisma.games.findUnique({
        where: { roomId: this.roomId },
        select: { id: true },
      });

      if (game) {
        await this.prisma.gamePlayers.create({
          data: {
            gameId: game.id,
            userId: userId,
            symbol: symbol,
            joinedAtMs: Date.now(),
          },
        });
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
  private async startGame(): Promise<void> {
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

    if (this.prisma) {
      await this.prisma.games.update({
        where: { roomId: this.roomId },
        data: {
          status: 'playing',
          startedAtMs: Date.now(),
        },
      });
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
  async handleMove(userId: number, row: number, col: number): Promise<void> {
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

      if (this.prisma) {
        this.moveNumber++;
        const game = await this.prisma.games.findUnique({
          where: { roomId: this.roomId },
          select: { id: true },
        });

        if (game) {
          await this.prisma.gameMoves.create({
            data: {
              gameId: game.id,
              playerId: userId,
              moveNumber: this.moveNumber,
              row: row,
              col: col,
              timestamp: Date.now(),
            },
          });
        }
      }

      this.broadcastState('game_update', newState);

      if (this.engine.isGameOver()) {
        this.broadcastState('game_end', newState);

        if (this.prisma) {
          const winnerId = newState.winner;
          const now = Date.now();

          const game = await this.prisma.games.findUnique({
            where: { roomId: this.roomId },
            select: {
              id: true,
              players: {
                select: { userId: true },
              },
            },
          });

          if (game) {
            // Update stats for all players
            for (const { userId: playerId } of game.players) {
              // Get current stats to calculate new bestWinStreak
              const currentStats = await this.prisma.playerStats.findUnique({
                where: { userId: playerId },
                select: { winStreak: true, bestWinStreak: true },
              });

              if (winnerId === null) {
                // Draw
                await this.prisma.playerStats.upsert({
                  where: { userId: playerId },
                  create: {
                    userId: playerId,
                    gamesPlayed: 1,
                    gamesDraw: 1,
                    winStreak: 0,
                    bestWinStreak: 0,
                    lastPlayedAtMs: now,
                  },
                  update: {
                    gamesPlayed: { increment: 1 },
                    gamesDraw: { increment: 1 },
                    winStreak: 0,
                    lastPlayedAtMs: now,
                  },
                });
              } else if (winnerId === playerId) {
                // Win
                const newWinStreak = (currentStats?.winStreak ?? 0) + 1;
                const newBestWinStreak = Math.max(currentStats?.bestWinStreak ?? 0, newWinStreak);

                await this.prisma.playerStats.upsert({
                  where: { userId: playerId },
                  create: {
                    userId: playerId,
                    gamesPlayed: 1,
                    gamesWon: 1,
                    winStreak: 1,
                    bestWinStreak: 1,
                    lastPlayedAtMs: now,
                  },
                  update: {
                    gamesPlayed: { increment: 1 },
                    gamesWon: { increment: 1 },
                    winStreak: newWinStreak,
                    bestWinStreak: newBestWinStreak,
                    lastPlayedAtMs: now,
                  },
                });
              } else {
                // Loss
                await this.prisma.playerStats.upsert({
                  where: { userId: playerId },
                  create: {
                    userId: playerId,
                    gamesPlayed: 1,
                    gamesLost: 1,
                    winStreak: 0,
                    bestWinStreak: 0,
                    lastPlayedAtMs: now,
                  },
                  update: {
                    gamesPlayed: { increment: 1 },
                    gamesLost: { increment: 1 },
                    winStreak: 0,
                    lastPlayedAtMs: now,
                  },
                });
              }

              // Delete the game (cascade will delete GamePlayers and GameMoves)
              await this.prisma.games.delete({
                where: { id: game.id },
              });
            }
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
