import crypto from 'node:crypto';

import type { FastifyInstance } from 'fastify';

import { GameEngine } from '../engine/GameEngine.js';
import { GameService } from '../services/GameService.js';

/**
 * @brief Controller for managing game lifecycle and matchmaking
 * @since 1.0.0
 * @security Validates user authentication before game operations
 *
 * @description
 * GameController orchestrates:
 * - Matchmaking queue management
 * - GameEngine lifecycle (create, start, stop, cleanup)
 * - Integration between WebSocket layer and persistence layer
 * - Player session tracking
 */
export class GameController {
  private activeGames: Map<string, GameEngine> = new Map();
  private waitingPlayers: Set<number> = new Set();
  private playerToGameMap: Map<number, string> = new Map();
  private gameService: GameService;

  constructor(private fastify: FastifyInstance) {
    this.gameService = new GameService(fastify);
  }

  /**
   * @brief Adds player to matchmaking queue
   * @param userId Player ID from JWT
   * @returns gameId if match found, null if queued
   * @throws Error if player cannot join (already in game, banned, etc.)
   * @since 1.0.0
   * @security Validates player eligibility before queueing
   *
   * @description
   * Matchmaking flow:
   * 1. Validate player can join (GameService.canPlayerJoin)
   * 2. Check if another player is waiting
   * 3. If yes: create game and return gameId
   * 4. If no: add to queue and return null
   *
   * @example
   * const gameId = await controller.joinQueue(userId);
   * if (gameId) {
   *   // Match found, game started
   * } else {
   *   // Player queued, waiting for opponent
   * }
   */
  async joinQueue(userId: number): Promise<string | null> {
    // Validate player eligibility
    const canJoin = await this.gameService.canPlayerJoin(userId);
    if (!canJoin) {
      throw new Error('Player cannot join game (already in game or restricted)');
    }

    // Check if player already in queue
    if (this.waitingPlayers.has(userId)) {
      this.fastify.log.warn(`Player ${userId} already in queue`);
      return null;
    }

    // Try to match with waiting player
    if (this.waitingPlayers.size > 0) {
      const opponentId = [...this.waitingPlayers][0];
      this.waitingPlayers.delete(opponentId);

      // Create game with matched players
      const gameId = await this.createGame(userId, opponentId);
      this.fastify.log.info(`Match found: ${userId} vs ${opponentId} (Game: ${gameId})`);
      return gameId;
    }

    // No opponent found, add to queue
    this.waitingPlayers.add(userId);
    this.fastify.log.info(`Player ${userId} added to queue (${this.waitingPlayers.size} waiting)`);
    return null;
  }

  /**
   * @brief Removes player from matchmaking queue
   * @param userId Player ID
   * @since 1.0.0
   */
  leaveQueue(userId: number): void {
    if (this.waitingPlayers.delete(userId)) {
      this.fastify.log.info(`Player ${userId} left queue`);
    }
  }

  /**
   * @brief Creates a new game instance
   * @param player1Id First player ID
   * @param player2Id Second player ID
   * @returns Unique game ID (UUID)
   * @throws Error if game creation fails
   * @since 1.0.0
   * @security Creates game record in database for audit trail
   *
   * @description
   * Game creation flow:
   * 1. Generate unique gameId (UUID)
   * 2. Persist game record in database (GameService)
   * 3. Create GameEngine instance
   * 4. Initialize game state (800x600 field)
   * 5. Track player-to-game mapping
   */
  async createGame(player1Id: number, player2Id: number): Promise<string> {
    const gameId = crypto.randomUUID();

    try {
      // Persist in database
      await this.gameService.createGame(player1Id, player2Id, gameId);

      // Create game engine
      const engine = new GameEngine();
      engine.initGame(800); // 800x800 game field
      this.activeGames.set(gameId, engine);

      // Track players
      this.playerToGameMap.set(player1Id, gameId);
      this.playerToGameMap.set(player2Id, gameId);

      this.fastify.log.info(`Game ${gameId} created: ${player1Id} vs ${player2Id}`);
      return gameId;
    } catch (error) {
      this.fastify.log.error(`Failed to create game: ${error}`);
      throw new Error('Game creation failed');
    }
  }

  /**
   * @brief Gets GameEngine instance by gameId
   * @param gameId Game identifier
   * @returns GameEngine instance or undefined if not found
   * @since 1.0.0
   */
  getGame(gameId: string): GameEngine | undefined {
    return this.activeGames.get(gameId);
  }

  /**
   * @brief Gets gameId for a specific player
   * @param userId Player ID
   * @returns gameId or undefined if player not in game
   * @since 1.0.0
   */
  getPlayerGame(userId: number): string | undefined {
    return this.playerToGameMap.get(userId);
  }

  /**
   * @brief Persists game result to database
   * @param gameId Game identifier
   * @param winnerId Winner's user ID
   * @param scores Final scores
   * @throws Error if game persistence fails
   * @since 1.0.0
   * @security Delegates to GameService for secure database operations
   *
   * @example
   * await controller.saveGameResult('uuid-123', 1, { player1: 5, player2: 3 });
   */
  async saveGameResult(
    gameId: string,
    winnerId: number,
    scores: { player1: number; player2: number }
  ): Promise<void> {
    try {
      await this.gameService.finishGame(gameId, winnerId, scores);
      this.fastify.log.info(`Game ${gameId} result saved. Winner: ${winnerId}`);
    } catch (error) {
      this.fastify.log.error(`Failed to save game result: ${error}`);
      throw error;
    }
  }

  /**
   * @brief Handles player disconnection
   * @param userId Disconnected player ID
   * @since 1.0.0
   * @security Cleans up game state and removes from active games
   *
   * @description
   * Disconnection flow:
   * 1. Remove from matchmaking queue (if queued)
   * 2. Find active game
   * 3. End game (opponent wins by forfeit)
   * 4. Clean up resources
   */
  async handleDisconnect(userId: number): Promise<void> {
    // Remove from queue
    this.leaveQueue(userId);

    // Check if in active game
    const gameId = this.playerToGameMap.get(userId);
    if (!gameId) {
      return;
    }

    const engine = this.activeGames.get(gameId);
    if (!engine) {
      return;
    }

    // TODO: Determine opponent and award forfeit win
    // For now, just cleanup
    this.cleanupGame(gameId);
    this.fastify.log.info(`Player ${userId} disconnected from game ${gameId}`);
  }

  /**
   * @brief Cleans up game resources
   * @param gameId Game identifier
   * @since 1.0.0
   * @security Ensures all references are removed to prevent memory leaks
   */
  private cleanupGame(gameId: string): void {
    // Remove game engine
    this.activeGames.delete(gameId);

    // Remove player mappings
    for (const [playerId, gId] of this.playerToGameMap.entries()) {
      if (gId === gameId) {
        this.playerToGameMap.delete(playerId);
      }
    }

    this.fastify.log.info(`Game ${gameId} cleaned up`);
  }

  /**
   * @brief Gets current queue size
   * @returns Number of players waiting
   * @since 1.0.0
   */
  getQueueSize(): number {
    return this.waitingPlayers.size;
  }

  /**
   * @brief Gets number of active games
   * @returns Number of games in progress
   * @since 1.0.0
   */
  getActiveGamesCount(): number {
    return this.activeGames.size;
  }

  /**
   * @brief Gets player statistics via GameService
   * @param userId Player ID
   * @returns Player stats or null if not found
   * @since 1.0.0
   * @security Delegates to GameService for secure database access
   *
   * @example
   * const stats = await controller.getPlayerStats(1);
   * // { wins: 10, losses: 5, winrate: 66.67, totalGames: 15 }
   */
  async getPlayerStats(userId: number): Promise<{
    wins: number;
    losses: number;
    winrate: number;
    totalGames: number;
  } | null> {
    return this.gameService.getPlayerStats(userId);
  }

  /**
   * @brief Gets player match history via GameService
   * @param userId Player ID
   * @param limit Maximum number of games (default: 10)
   * @returns Array of game records with opponent info and scores
   * @since 1.0.0
   * @security Delegates to GameService for secure database access
   *
   * @example
   * const history = await controller.getPlayerHistory(1, 5);
   * // [{ gameId: 'uuid', opponentUsername: 'john', isWin: true, score: '5-3', ... }]
   */
  async getPlayerHistory(
    userId: number,
    limit: number = 10
  ): Promise<
    Array<{
      gameId: string;
      opponentId: number;
      opponentUsername: string;
      isWin: boolean;
      score: string;
      finishedAtMs: number;
    }>
  > {
    return this.gameService.getPlayerHistory(userId, limit);
  }
}
