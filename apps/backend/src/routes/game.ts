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

import { GameManager } from '../services/game/GameManager.js';

/**
 * @brief Authenticates a WebSocket connection using JWT tokens
 * @param fastify :: Fastify instance with jwt and database decorators
 * @param authToken :: Signed authToken cookie value
 * @param refreshToken :: Optional signed refreshToken cookie value
 * @returns JwtPayload if authentication successful, null otherwise
 * @security Uses same authentication logic as REST endpoints (fastify.authenticate) !!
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
          const sessionCheck = fastify.betterSqlite3
            .prepare(
              'SELECT id FROM RefreshSessions WHERE jti = ? AND userId = ? AND revokedAtMs IS NULL AND expiresAtMs > ? LIMIT 1'
            )
            .get(refreshPayload.jti, payload.id, now) as { id: number } | undefined;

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
    const activeSession = fastify.betterSqlite3
      .prepare(
        'SELECT id FROM RefreshSessions WHERE userId = ? AND revokedAtMs IS NULL AND expiresAtMs > ? LIMIT 1'
      )
      .get(payload.id, now) as { id: number } | undefined;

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
  // Récupérer l'instance singleton du gestionnaire de salles
  const gameManager = GameManager.getInstance();

  // Initialiser la référence à la base de données
  gameManager.setDatabase(fastify.betterSqlite3);

  // ==========================================================================
  // REST API - POST /api/game/create
  // ==========================================================================

  /**
   * Endpoint REST: Créer une nouvelle partie
   *
   * Nécessite authentification JWT
   *
   * Body: { mode: '1v1' | '1v1v1' }
   * Response: { statusCode: 200, data: { roomId: string, mode: string } }
   */
  fastify.withTypeProvider<ZodTypeProvider>().post(
    '/api/game/create',
    {
      onRequest: [fastify.authenticate], // Middleware d'authentification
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
        // Créer la salle via GameManager
        const room = gameManager.createRoom(mode, user.id, visibility, roomName);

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
        // Gérer l'erreur "Room name already taken"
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

  // ==========================================================================
  // REST API - GET /api/game/rooms
  // ==========================================================================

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

  // ==========================================================================
  // WebSocket - GET /ws/game/:roomId
  // ==========================================================================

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
      // Étape 1: Authentification JWT via cookie (uses same logic as REST)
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
      // Étape 2: Vérifier que la salle existe
      // ======================================================================

      const room = gameManager.getRoom(roomId);
      if (!room) {
        socket.send(JSON.stringify({ type: 'error', payload: { message: 'Room not found' } }));
        socket.close();
        return;
      }

      // ======================================================================
      // Étape 3: Ajouter le joueur à la salle
      // ======================================================================

      const joined = room.addPlayer(socket, user.id, user.username);
      if (!joined) {
        socket.send(JSON.stringify({ type: 'error', payload: { message: 'Room is full' } }));
        socket.close();
        return;
      }

      // ======================================================================
      // Étape 4: Envoyer confirmation de connexion avec état initial
      // 🔴 DÉPENDANCE YASSINE: room.getState() retourne GameState
      // ======================================================================

      const state = room.getState();
      const playerIndex = state?.players.findIndex((p) => p.userId === user.id) ?? -1;

      socket.send(
        JSON.stringify({
          type: 'room_joined',
          payload: {
            roomId,
            playerIndex,
            state,
          },
        })
      );

      // Notifier les autres joueurs qu'un nouveau joueur a rejoint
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

      const HEARTBEAT_INTERVAL_MS = 30000;
      const pingInterval = setInterval(() => {
        if (socket.readyState === 1) {
          socket.ping();
        }
      }, HEARTBEAT_INTERVAL_MS);

      // ======================================================================
      // Étape 5: Gérer les messages entrants du client
      // ======================================================================

      socket.on('message', async (rawData: Buffer | ArrayBuffer | Buffer[]) => {
        try {
          // Parser le message JSON
          const data = JSON.parse(rawData.toString());

          // Valider avec Zod
          const parsed = gameClientMessageSchema.safeParse(data);

          if (!parsed.success) {
            socket.send(
              JSON.stringify({ type: 'error', payload: { message: 'Invalid message format' } })
            );
            return;
          }

          const message = parsed.data;

          // Router selon le type de message
          switch (message.type) {
            case 'move':
              // 🔴 DÉPENDANCE YASSINE: handleMove() utilise GameEngine
              room.handleMove(user.id, message.payload.row, message.payload.col);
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
      // Étape 6: Gérer la déconnexion du client
      // ======================================================================

      socket.on('close', (): void => {
        clearInterval(pingInterval);

        fastify.log.info(
          { userId: user.id, username: user.username, roomId },
          'User left game room'
        );

        // Retirer le joueur de la salle
        gameManager.leaveRoom(roomId, user.id);

        // Notifier les autres joueurs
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
      // Étape 7: Gérer les erreurs WebSocket
      // ======================================================================

      socket.on('error', (error: Error): void => {
        clearInterval(pingInterval);

        fastify.log.error(error, 'WebSocket error in game room');
        gameManager.leaveRoom(roomId, user.id);
      });
    }
  );
}
