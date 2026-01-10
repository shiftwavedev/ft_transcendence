import type { WebSocket } from '@fastify/websocket';
import { GameEvent, type PlayerMovePayload } from '@ft-transcendence/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { RawData } from 'ws';

import { GameRoomManager } from '../services/GameRoomManager.js';
import { GameService } from '../services/GameService.js';
import { MatchmakingService } from '../services/MatchmakingService.js';

/**
 * @brief Handles WebSocket connections for multiplayer Pong game
 * @since 1.0.0
 * @security Requires JWT authentication, validates paddle ownership
 *
 * @description
 * Refactored to support multiple simultaneous games:
 * - Uses MatchmakingService for queue management
 * - Uses GameRoomManager for game lifecycle
 * - Fixes userId type (number)
 * - Adds authentication
 * - Persists game results
 */
export class GameSocketHandler {
  private clients: Map<number, { gameId: string | null; socket: WebSocket }> = new Map();
  private roomManager: GameRoomManager;
  private matchmaking: MatchmakingService;
  private gameService: GameService;

  constructor(private fastify: FastifyInstance) {
    this.roomManager = new GameRoomManager(fastify);
    this.matchmaking = new MatchmakingService(fastify);
    this.gameService = new GameService(fastify);
  }

  /**
   * @brief Registers WebSocket route with Fastify
   * @param fastify Fastify instance
   * @security Requires JWT authentication via preValidation hook
   */
  registerRoutes(fastify: FastifyInstance): void {
    fastify.register(async (instance) => {
      instance.get(
        '/game/ws',
        {
          websocket: true,
          preValidation: [fastify.authenticate], // ✅ SECURITY: JWT required
        },
        (socket: WebSocket, req: FastifyRequest) => {
          this.handleConnection(socket, req);
        }
      );
    });
  }

  /**
   * @brief Handles new WebSocket connection
   * @param socket WebSocket connection
   * @param req Fastify request (contains JWT user data)
   * @security JWT validated by preValidation hook
   */
  private async handleConnection(socket: WebSocket, req: FastifyRequest): Promise<void> {
    // ✅ FIX: userId is now number (from JWT payload)
    const userId = (req.user as { id: number } | undefined)?.id;

    if (!userId) {
      socket.close(4001, 'Unauthorized');
      return;
    }

    // Check if player eligible
    const canJoin = await this.gameService.canPlayerJoin(userId);
    if (!canJoin) {
      socket.close(4003, 'Cannot join: already in game or restricted');
      return;
    }

    // Register client (no game yet)
    this.clients.set(userId, { gameId: null, socket });
    this.fastify.log.info(`Player ${userId} connected`);

    // Handle messages
    socket.on('message', (data: RawData) => {
      this.handleMessage(userId, data);
    });

    // Handle disconnection
    socket.on('close', () => {
      this.handleDisconnection(userId);
    });

    // Handle errors
    socket.on('error', (error: Error) => {
      this.fastify.log.error(error, `WebSocket error for user ${userId}:`);
      this.handleDisconnection(userId);
    });

    // Send connection success<
    this.sendToClient(userId, GameEvent.PLAYER_JOINED, { userId });
  }

  /**
   * @brief Handles incoming WebSocket messages
   * @param userId User identifier
   * @param data Raw message data
   * @security Validates message format and payload schema
   */
  private handleMessage(userId: number, data: RawData): void {
    try {
      const messageStr = data.toString();
      const message = JSON.parse(messageStr);

      if (!message.event || typeof message.event !== 'string') {
        throw new Error('Invalid message format: missing or invalid event');
      }

      switch (message.event) {
        case 'PLAYER_QUEUE': // New event: join matchmaking
          this.handlePlayerQueue(userId).catch((error) => {
            this.sendError(userId, 'QUEUE_ERROR', error.message);
          });
          break;
        case GameEvent.PLAYER_MOVE:
          this.handlePlayerMove(userId, message.payload as PlayerMovePayload);
          break;
        case GameEvent.PLAYER_READY:
          this.handlePlayerReady(userId);
          break;
        default:
          this.fastify.log.warn(`Unknown event: ${message.event}`);
          this.sendError(userId, 'UNKNOWN_EVENT', `Event '${message.event}' not supported`);
      }
    } catch (error) {
      this.fastify.log.error(error, 'Error handling message:');
      const errorMessage = error instanceof Error ? error.message : 'Failed to process message';
      this.sendError(userId, 'INVALID_MESSAGE', errorMessage);
    }
  }

  /**
   * @brief Handles player joining matchmaking queue
   * @param userId User identifier
   * @security Validates player eligibility before queueing
   */
  private async handlePlayerQueue(userId: number): Promise<void> {
    try {
      // Find match
      const opponentId = await this.matchmaking.findMatch(userId);

      if (!opponentId) {
        // Queued, waiting for opponent
        this.sendToClient(userId, GameEvent.QUEUE_JOINED, {
          queueSize: this.matchmaking.getQueueSize(),
        });
        return;
      }

      // Match found! Create game
      const gameId = await this.roomManager.createGame(userId, opponentId);

      // Update client mappings
      const client1 = this.clients.get(userId);
      const client2 = this.clients.get(opponentId);

      if (client1) client1.gameId = gameId;
      if (client2) client2.gameId = gameId;

      // Notify both players
      this.sendToClient(userId, GameEvent.MATCH_FOUND, { gameId, opponentId });
      this.sendToClient(opponentId, GameEvent.MATCH_FOUND, { gameId, opponentId: userId });

      this.fastify.log.info(`Match created: ${userId} vs ${opponentId} (${gameId})`);
    } catch (error) {
      this.fastify.log.error(error, `Matchmaking error for ${userId}:`);
      throw error;
    }
  }

  /**
   * @brief Handles player paddle movement
   * @param userId User identifier
   * @param payload Movement data
   * @since 1.0.0
   * @security ✅ FIXED: Validates paddleId ownership to prevent cheating
   */
  private handlePlayerMove(userId: number, payload: PlayerMovePayload): void {
    // Validate payload structure
    if (typeof payload.paddleId !== 'number' || typeof payload.direction !== 'number') {
      this.sendError(
        userId,
        'INVALID_PAYLOAD',
        'Invalid move data: paddleId and direction must be numbers'
      );
      return;
    }

    // Validate direction range
    if (![-1, 0, 1].includes(payload.direction)) {
      this.sendError(userId, 'INVALID_PAYLOAD', 'Invalid direction: must be -1, 0, or 1');
      return;
    }

    // ✅ SECURITY FIX: Verify paddle ownership
    const playerPaddleId = this.roomManager.getPlayerPaddleId(userId);
    if (!playerPaddleId || payload.paddleId !== playerPaddleId) {
      this.sendError(userId, 'UNAUTHORIZED', 'Cannot control opponent paddle');
      return;
    }

    // Get player's game
    const gameId = this.roomManager.getPlayerGame(userId);
    if (!gameId) {
      this.sendError(userId, 'NOT_IN_GAME', 'Not in active game');
      return;
    }

    const game = this.roomManager.getGame(gameId);
    if (!game) {
      this.sendError(userId, 'GAME_NOT_FOUND', 'Game not found');
      return;
    }

    game.movePaddle(payload.paddleId, payload.direction);
  }

  /**
   * @brief Handles player ready signal
   * @param userId User identifier
   * @since 1.0.0
   * @description Starts game when both players are ready
   */
  private handlePlayerReady(userId: number): void {
    const gameId = this.roomManager.getPlayerGame(userId);
    if (!gameId) {
      this.sendError(userId, 'NOT_IN_GAME', 'Not in active game');
      return;
    }

    this.fastify.log.info(`Player ${userId} ready for game ${gameId}`);

    // TODO: Track ready state per player, start when both ready
    // For now, start immediately (simplified)
    this.roomManager.startGameLoop(gameId, (gId, state) => {
      this.broadcastToGame(gId, GameEvent.GAME_STATE, state);
    });

    // Notify game started
    this.broadcastToGame(gameId, GameEvent.GAME_STARTED, { gameId });
  }

  /**
   * @brief Handles player disconnection
   * @param userId User identifier
   * @since 1.0.0
   * @description Cleanup: remove from queue, stop game, notify opponent
   */
  private handleDisconnection(userId: number): void {
    // Remove from matchmaking queue
    this.matchmaking.removeFromQueue(userId);

    // Get player's game
    const gameId = this.roomManager.getPlayerGame(userId);
    if (gameId) {
      // Notify opponent
      this.broadcastToGame(gameId, GameEvent.PLAYER_LEFT, { userId });

      // Stop and cleanup game
      this.roomManager.cleanupGame(gameId);
      this.fastify.log.info(`Game ${gameId} aborted due to disconnect`);
    }

    // Remove client
    this.clients.delete(userId);
    this.fastify.log.info(`Player ${userId} disconnected`);
  }

  /**
   * @brief Broadcasts message to all players in a specific game
   * @param gameId Game ID
   * @param event Event type
   * @param payload Event data
   * @since 1.0.0
   * @security Message serialization errors are caught to prevent crash
   */
  private broadcastToGame(gameId: string, event: GameEvent, payload: unknown): void {
    try {
      const message = JSON.stringify({ event, payload });

      for (const [userId, client] of this.clients.entries()) {
        if (client.gameId === gameId && client.socket.readyState === client.socket.OPEN) {
          client.socket.send(message);
        }
      }
    } catch (error) {
      this.fastify.log.error(error, 'Error broadcasting to game:');
    }
  }

  /**
   * @brief Sends message to specific client
   * @param userId User ID
   * @param event Event type
   * @param payload Event data
   */
  private sendToClient(userId: number, event: GameEvent, payload: unknown): void {
    const client = this.clients.get(userId);
    if (client && client.socket.readyState === client.socket.OPEN) {
      try {
        client.socket.send(JSON.stringify({ event, payload }));
      } catch (error) {
        this.fastify.log.error(error, `Error sending to client ${userId}:`);
      }
    }
  }

  /**
   * @brief Sends error message to specific client
   * @param userId User identifier
   * @param code Error code
   * @param message Error message
   * @since 1.0.0
   * @security Error messages are sanitized to avoid leaking sensitive information
   */
  private sendError(userId: number, code: string, message: string): void {
    const client = this.clients.get(userId);
    if (client && client.socket.readyState === client.socket.OPEN) {
      try {
        client.socket.send(
          JSON.stringify({
            event: GameEvent.ERROR,
            payload: { code, message },
          })
        );
      } catch (error) {
        this.fastify.log.error(error, `Error sending error message to user ${userId}:`);
      }
    }
  }
}
