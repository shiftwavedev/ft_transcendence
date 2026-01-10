import type { FastifyInstance } from 'fastify';

import { GameRoomManager } from '../game/services/GameRoomManager.js';
import { GameService } from '../game/services/GameService.js';
import { MatchmakingService } from '../game/services/MatchmakingService.js';
import { GameSocketHandler } from '../game/websocket/GameSocketHandler.js';

/**
 * @brief Registers game WebSocket routes and REST API endpoints
 * @param fastify Fastify instance
 * @since 1.0.0
 * @security All routes require JWT authentication
 *
 * @description
 * Registers:
 * - WebSocket endpoint for real-time game (ws://host:port/game/ws)
 * - REST endpoints for player statistics and match history
 *
 * Architecture:
 * - GameSocketHandler: WebSocket layer (real-time communication)
 * - MatchmakingService: Queue management
 * - GameRoomManager: Game lifecycle and rooms
 * - GameService: Database persistence and stats
 *
 * WebSocket game flow:
 * 1. Client connects to ws://host:port/game/ws
 * 2. JWT validation via authenticate hook
 * 3. GameSocketHandler manages connection lifecycle
 * 4. Game starts when 2 players connected
 * 5. Server-side game loop broadcasts state at 60 FPS
 *
 * @example
 * // Frontend WebSocket connection
 * const ws = new WebSocket('ws://localhost:8000/game/ws');
 * ws.onmessage = (event) => {
 *   const { event: type, payload } = JSON.parse(event.data);
 *   if (type === 'GAME_STATE') {
 *     updateCanvas(payload);
 *   }
 * };
 *
 * // REST API usage
 * const stats = await fetch('/api/game/stats/1');
 * const history = await fetch('/api/game/history/1?limit=5');
 */
export async function registerGameRoutes(fastify: FastifyInstance): Promise<void> {
  // Initialize services (clean architecture)
  const gameService = new GameService(fastify);
  const matchmakingService = new MatchmakingService(fastify);
  const gameRoomManager = new GameRoomManager(fastify);
  const gameSocketHandler = new GameSocketHandler(fastify);

  // Register WebSocket routes (handled by GameSocketHandler)
  // This registers: GET /game/ws { websocket: true, preValidation: [authenticate] }
  gameSocketHandler.registerRoutes(fastify);

  // ========================================
  // REST API ENDPOINTS
  // ========================================

  /**
   * @route GET /api/game/stats/:userId
   * @desc Get player statistics (wins, losses, winrate)
   * @access Private
   * @returns Player stats object or 404 if not found
   */
  fastify.get<{ Params: { userId: string } }>(
    '/api/game/stats/:userId',
    {
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const userId = Number.parseInt(request.params.userId, 10);

      if (Number.isNaN(userId)) {
        return reply.code(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'Invalid userId parameter',
        });
      }

      const stats = await gameService.getPlayerStats(userId);

      if (!stats) {
        return reply.code(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Player statistics not found',
        });
      }

      return stats;
    }
  );

  /**
   * @route GET /api/game/history/:userId
   * @desc Get player match history
   * @access Private
   * @query limit - Maximum number of games (default: 10, max: 50)
   * @returns Array of game records
   */
  fastify.get<{ Params: { userId: string }; Querystring: { limit?: string } }>(
    '/api/game/history/:userId',
    {
      preValidation: [fastify.authenticate],
    },
    async (request, reply) => {
      const userId = Number.parseInt(request.params.userId, 10);
      const limitParam = request.query.limit ? Number.parseInt(request.query.limit, 10) : 10;

      if (Number.isNaN(userId)) {
        return reply.code(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: 'Invalid userId parameter',
        });
      }

      // Clamp limit between 1 and 50
      const limit = Math.max(1, Math.min(limitParam, 50));

      const history = await gameService.getPlayerHistory(userId, limit);
      return history;
    }
  );

  /**
   * @route GET /api/game/queue-status
   * @desc Get current matchmaking queue status
   * @access Private
   * @returns Queue size and active games count
   */
  fastify.get(
    '/api/game/queue-status',
    {
      preValidation: [fastify.authenticate],
    },
    async () => {
      return {
        queueSize: matchmakingService.getQueueSize(),
        activeGames: gameRoomManager.getActiveGamesCount(),
      };
    }
  );

  fastify.log.info('✅ Game routes registered:');
  fastify.log.info('   - WebSocket: ws://localhost:8000/game/ws');
  fastify.log.info('   - REST API: GET /api/game/stats/:userId');
  fastify.log.info('   - REST API: GET /api/game/history/:userId');
  fastify.log.info('   - REST API: GET /api/game/queue-status');
}
