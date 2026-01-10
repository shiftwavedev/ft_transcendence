import crypto from 'node:crypto';

import type { FastifyInstance } from 'fastify';

import { GameEngine } from '../engine/GameEngine.js';

import { GameService } from './GameService.js';

/**
 * @brief Manages multiple game rooms and player mappings
 * @since 1.0.0
 * @security Validates paddle ownership to prevent cheating
 *
 * @description
 * Handles:
 * - Multiple simultaneous games (Map<gameId, GameEngine>)
 * - Player to game mapping
 * - Player to paddle mapping (prevents controlling opponent paddle)
 * - Game loops (one per game)
 * - Cleanup and persistence
 */
export class GameRoomManager {
  private games: Map<string, GameEngine> = new Map();
  private playerToGame: Map<number, string> = new Map();
  private playerToPaddle: Map<number, number> = new Map(); // userId → paddleId (1 or 2)
  private gameLoops: Map<string, NodeJS.Timeout> = new Map();
  private gameService: GameService;

  constructor(private fastify: FastifyInstance) {
    this.gameService = new GameService(fastify);
  }

  /**
   * @brief Creates a new game room
   * @param player1Id First player
   * @param player2Id Second player
   * @returns gameId
   * @throws Error if game creation fails
   */
  async createGame(player1Id: number, player2Id: number): Promise<string> {
    const gameId = crypto.randomUUID();

    try {
      // Persist to database
      await this.gameService.createGame(player1Id, player2Id, gameId);

      // Create game engine
      const engine = new GameEngine();
      engine.initGame(800);
      this.games.set(gameId, engine);

      // Map players to game and paddles
      this.playerToGame.set(player1Id, gameId);
      this.playerToGame.set(player2Id, gameId);
      this.playerToPaddle.set(player1Id, 1); // Player 1 → Paddle 1 (left)
      this.playerToPaddle.set(player2Id, 2); // Player 2 → Paddle 2 (right)

      this.fastify.log.info(`Game ${gameId} created: P1=${player1Id}, P2=${player2Id}`);
      return gameId;
    } catch (error) {
      this.fastify.log.error(`Failed to create game: ${error}`);
      throw new Error('Game creation failed');
    }
  }

  /**
   * @brief Gets game by ID
   */
  getGame(gameId: string): GameEngine | undefined {
    return this.games.get(gameId);
  }

  /**
   * @brief Gets gameId for a player
   */
  getPlayerGame(userId: number): string | undefined {
    return this.playerToGame.get(userId);
  }

  /**
   * @brief Gets paddle ID for a player (SECURITY)
   * @param userId Player ID
   * @returns paddleId (1 or 2) or undefined
   * @security Prevents player from controlling opponent's paddle
   */
  getPlayerPaddleId(userId: number): number | undefined {
    return this.playerToPaddle.get(userId);
  }

  /**
   * @brief Starts game loop for a specific game
   * @param gameId Game ID
   * @param broadcastCallback Callback to broadcast state
   */
  startGameLoop(gameId: string, broadcastCallback: (gameId: string, state: unknown) => void): void {
    if (this.gameLoops.has(gameId)) {
      this.fastify.log.warn(`Game loop already running for ${gameId}`);
      return;
    }

    const game = this.games.get(gameId);
    if (!game) {
      this.fastify.log.error(`Cannot start loop: game ${gameId} not found`);
      return;
    }

    game.startGame();
    this.fastify.log.info(`Starting game loop for ${gameId}`);

    const interval = setInterval(() => {
      game.update(1 / 60);
      const state = game.getState();

      if (state) {
        broadcastCallback(gameId, state);
      }

      // Check game over
      if (game.isFinished()) {
        this.stopGameLoop(gameId);
        this.handleGameOver(gameId).catch((error) => {
          this.fastify.log.error(`Error handling game over: ${error}`);
        });
      }
    }, 1000 / 60); // 60 FPS

    this.gameLoops.set(gameId, interval);
  }

  /**
   * @brief Stops game loop
   */
  stopGameLoop(gameId: string): void {
    const interval = this.gameLoops.get(gameId);
    if (interval) {
      clearInterval(interval);
      this.gameLoops.delete(gameId);
      this.fastify.log.info(`Game loop stopped for ${gameId}`);
    }
  }

  /**
   * @brief Handles game over: persist result and cleanup
   */
  private async handleGameOver(gameId: string): Promise<void> {
    const game = this.games.get(gameId);
    if (!game) return;

    const state = game.getState();
    if (!state || !state.score) return;

    // Determine winner
    const player1Won = state.score.paddle1 >= 5;
    const player1Id = this.getPlayerIdByPaddle(gameId, 1);
    const player2Id = this.getPlayerIdByPaddle(gameId, 2);

    if (!player1Id || !player2Id) {
      this.fastify.log.error(`Cannot determine players for game ${gameId}`);
      return;
    }

    const winnerId = player1Won ? player1Id : player2Id;

    // Persist result
    try {
      await this.gameService.finishGame(gameId, winnerId, {
        player1: state.score.paddle1,
        player2: state.score.paddle2,
      });
      this.fastify.log.info(`Game ${gameId} finished. Winner: ${winnerId}`);
    } catch (error) {
      this.fastify.log.error(`Failed to persist game result: ${error}`);
    }

    // Cleanup after 5 seconds (allows final state broadcast)
    setTimeout(() => {
      this.cleanupGame(gameId);
    }, 5000);
  }

  /**
   * @brief Cleans up game resources
   */
  cleanupGame(gameId: string): void {
    this.stopGameLoop(gameId);
    this.games.delete(gameId);

    // Remove player mappings
    for (const [userId, gId] of this.playerToGame.entries()) {
      if (gId === gameId) {
        this.playerToGame.delete(userId);
        this.playerToPaddle.delete(userId);
      }
    }

    this.fastify.log.info(`Game ${gameId} cleaned up`);
  }

  /**
   * @brief Gets player ID by paddle ID in a game
   */
  private getPlayerIdByPaddle(gameId: string, paddleId: number): number | undefined {
    for (const [userId, gId] of this.playerToGame.entries()) {
      if (gId === gameId && this.playerToPaddle.get(userId) === paddleId) {
        return userId;
      }
    }
    return undefined;
  }

  /**
   * @brief Gets active games count
   */
  getActiveGamesCount(): number {
    return this.games.size;
  }

  /**
   * @brief Checks if player is in a game
   */
  isPlayerInGame(userId: number): boolean {
    return this.playerToGame.has(userId);
  }
}
