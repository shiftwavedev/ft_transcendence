import type { WebSocket } from '@fastify/websocket';
import {
  availableRoomsResponseSchema,
  createGameResponseSchema,
  createGameSchema,
  errorResponseSchema,
  gameClientMessageSchema,
  roomIdParamSchema,
} from '@ft-transcendence/shared-types';
import type { JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import { type ZodTypeProvider } from 'fastify-type-provider-zod';

import { GAME_TIMING, WS_READY_STATE } from '../services/game/constants.js';
import { GameManager } from '../services/game/GameManager.js';

/**
 * Authenticates a WebSocket connection using JWT tokens
 *
 * Uses same authentication logic as REST endpoints (fastify.authenticate)
 *
 * @param fastify - Fastify instance with jwt and database decorators
 * @param authToken - Signed authToken cookie value
 * @param refreshToken - Optional signed refreshToken cookie value
 * @returns JwtPayload if authentication successful, null otherwise
 */
async function authenticateWebSocket(
  fastify: FastifyInstance,
  authToken: string | undefined,
  refreshToken: string | undefined
): Promise<JwtPayload | null> {
  try {
    if (!authToken) {
      return null;
    }

    const cookieValue = fastify.unsignCookie(authToken);
    if (!cookieValue.valid || !cookieValue.value) {
      return null;
    }

    const payload = fastify.jwt.verify(cookieValue.value) as JwtPayload;

    if (payload.typ !== 'access' || !payload.id) {
      return null;
    }

    if (refreshToken) {
      try {
        const refreshPayload = fastify.jwt.verify(refreshToken) as {
          typ?: string;
          jti?: string;
          id?: number;
        };

        if (
          refreshPayload.typ === 'refresh' &&
          refreshPayload.jti &&
          refreshPayload.id === payload.id
        ) {
          const now = Date.now();
          const sessionCheck = await fastify.prisma.refreshSessions.findFirst({
            where: {
              jti: refreshPayload.jti,
              userId: payload.id,
              revokedAtMs: null,
              expiresAtMs: { gt: now },
            },
            select: { id: true },
          });

          if (!sessionCheck) {
            return null;
          }
          return payload;
        }
      } catch {
        // Refresh token verification failed, fall through to fallback check
      }
    }

    const now = Date.now();
    const activeSession = await fastify.prisma.refreshSessions.findFirst({
      where: {
        userId: payload.id,
        revokedAtMs: null,
        expiresAtMs: { gt: now },
      },
      select: { id: true },
    });

    if (!activeSession) {
      return null;
    }

    return payload;
  } catch (error) {
    fastify.log.error({ error }, 'WebSocket authentication error');
    return null;
  }
}

/**
 * Enregistre toutes les routes liées au jeu (REST + WebSocket)
 * @param fastify - Instance Fastify
 */
export async function registerGameRoutes(fastify: FastifyInstance): Promise<void> {
  // Get singleton instance of game manager
  const gameManager = GameManager.getInstance();

  // Initialize database reference
  gameManager.setDatabase(fastify.prisma);

  /**
   * REST Endpoint: Create a new game
   *
   * Requires JWT authentication
   *
   * Body: { mode: '1v1' | '1v1v1' }
   * Response: { statusCode: 200, data: { roomId: string, mode: string } }
   */
  fastify.withTypeProvider<ZodTypeProvider>().post(
    '/api/game/create',
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: createGameSchema,
        response: {
          200: createGameResponseSchema,
          409: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const user = request.user as JwtPayload;
      const { mode, visibility, roomName } = request.body;

      try {
        // Create room via GameManager
        const room = await gameManager.createRoom(mode, user.id, visibility, roomName);

        return reply.send({
          statusCode: 200,
          data: {
            roomId: room.roomId,
            mode: room.mode,
            visibility: room.getVisibility(),
            roomName: room.getRoomName(),
          },
        });
      } catch (error) {
        // Handle "Room name already taken" error
        if (error instanceof Error && error.message === 'Room name already taken') {
          return reply.code(409).send({
            statusCode: 409,
            error: 'Conflict',
            message: 'Room name already taken',
          });
        }
        // Autres erreurs
        fastify.log.error({ error }, 'Failed to create room');
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal Server Error',
          message: 'Failed to create room',
        });
      }
    }
  );

  /**
   * Endpoint REST: Lister les salles disponibles
   *
   * Nécessite authentification JWT
   *
   * Response: { statusCode: 200, data: { rooms: Array<{roomId, mode, players, maxPlayers}> } }
   *
   * 🔴 DÉPENDANCE BD (Frontend): Utilisé par GameLobbyPage
   */
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/game/rooms',
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: availableRoomsResponseSchema,
        },
      },
    },
    async (_, reply) => {
      const rooms = gameManager.getAvailableRooms();

      return reply.send({
        statusCode: 200,
        data: { rooms },
      });
    }
  );

  /**
   * Endpoint WebSocket: Connexion à une salle de jeu
   *
   * Flux:
   * 1. Authentification via cookie JWT
   * 2. Vérification que la salle existe
   * 3. Ajout du joueur à la salle
   * 4. Envoi de l'état initial au joueur
   * 5. Écoute des messages entrants (move, leave)
   * 6. Gestion déconnexion/erreurs
   *
   * 🔴 DÉPENDANCE BD (Frontend): Utilisé par useGame.ts hook
   */
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/ws/game/:roomId',
    {
      websocket: true,
      schema: {
        params: roomIdParamSchema,
      },
    },
    async (socket: WebSocket, request) => {
      const { roomId } = request.params;

      // ======================================================================
      // Step 1: JWT Authentication via cookie (uses same logic as REST)
      // ======================================================================

      const user = await authenticateWebSocket(
        fastify,
        request.cookies.authToken,
        request.cookies.refreshToken
      );

      if (!user) {
        socket.send(JSON.stringify({ type: 'error', payload: { message: 'Unauthorized' } }));
        socket.close();
        return;
      }

      // ======================================================================
      // Step 2: Verify room exists
      // ======================================================================

      const room = gameManager.getRoom(roomId);
      if (!room) {
        socket.send(JSON.stringify({ type: 'error', payload: { message: 'Room not found' } }));
        socket.close();
        return;
      }

      // ======================================================================
      // Step 3: Add player to room
      // ======================================================================

      const joined = await room.addPlayer(socket, user.id, user.username);
      if (!joined) {
        socket.send(JSON.stringify({ type: 'error', payload: { message: 'Room is full' } }));
        socket.close();
        return;
      }

      // ======================================================================
      // Step 4: Send connection confirmation with initial state
      // ======================================================================

      const state = room.getState();
      const playerIndex = state?.players.findIndex((p) => p.userId === user.id) ?? -1;

      socket.send(
        JSON.stringify({
          type: 'room_joined',
          payload: {
            roomId,
            roomName: room.getRoomName(),
            playerIndex,
            state,
          },
        })
      );

      // Notify other players that a new player has joined
      room.broadcast({
        type: 'player_joined',
        payload: {
          userId: user.id,
          username: user.username,
          state: room.getState(),
        },
      });

      fastify.log.info(
        { userId: user.id, username: user.username, roomId },
        'User joined game room'
      );

      const pingInterval = setInterval(() => {
        if (socket.readyState === WS_READY_STATE.OPEN) {
          socket.ping();
        }
      }, GAME_TIMING.HEARTBEAT_INTERVAL_MS);

      // ======================================================================
      // Step 5: Handle incoming client messages
      // ======================================================================

      socket.on('message', async (rawData: Buffer | ArrayBuffer | Buffer[]) => {
        try {
          // Parse JSON message
          const data = JSON.parse(rawData.toString());

          // Validate with Zod
          const parsed = gameClientMessageSchema.safeParse(data);

          if (!parsed.success) {
            socket.send(
              JSON.stringify({ type: 'error', payload: { message: 'Invalid message format' } })
            );
            return;
          }

          const message = parsed.data;

          // Route based on message type
          switch (message.type) {
            case 'move':
              await room.handleMove(user.id, message.payload.row, message.payload.col);
              break;

            case 'leave':
              socket.close();
              break;
          }
        } catch (error) {
          fastify.log.error(error);
          socket.send(
            JSON.stringify({ type: 'error', payload: { message: 'Failed to process message' } })
          );
        }
      });

      // ======================================================================
      // Step 6: Handle client disconnection
      // ======================================================================

      socket.on('close', (): void => {
        clearInterval(pingInterval);

        fastify.log.info(
          { userId: user.id, username: user.username, roomId },
          'User left game room'
        );

        // Remove player from room (async but don't await in event handler)
        gameManager.leaveRoom(roomId, user.id).catch((error) => {
          fastify.log.error(error, 'Error leaving room on close');
        });

        // Notify other players
        const currentRoom = gameManager.getRoom(roomId);
        if (currentRoom) {
          currentRoom.broadcast({
            type: 'player_left',
            payload: {
              userId: user.id,
              username: user.username,
              state: currentRoom.getState(),
            },
          });
        }
      });

      // ======================================================================
      // Step 7: Handle WebSocket errors
      // ======================================================================

      socket.on('error', (error: Error): void => {
        clearInterval(pingInterval);

        fastify.log.error(error, 'WebSocket error in game room');
        gameManager.leaveRoom(roomId, user.id).catch((leaveError) => {
          fastify.log.error(leaveError, 'Error leaving room on error');
        });
      });
    }
  );
}
