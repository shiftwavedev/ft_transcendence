// import type { WebSocket } from '@fastify/websocket';
// import type { JwtPayload } from '@ft-transcendence/shared-types';
// import type { FastifyInstance } from 'fastify';
// import type { ZodTypeProvider } from 'fastify-type-provider-zod';
// import { z } from 'zod';

// import { GameManager } from '../services/game/GameManager.js';

// // ============================================================================
// // Schémas de Validation Zod
// // ============================================================================

// /**
//  * Schéma pour la création d'une partie
//  */
// const createGameSchema = z.object({
//   mode: z.enum(['1v1', '1v1v1']),
// });

// /**
//  * Schéma pour valider les messages envoyés par les clients WebSocket
//  * Utilise discriminatedUnion sur le champ 'type' pour typage précis
//  */
// const gameClientMessageSchema = z.discriminatedUnion('type', [
//   // Message: Jouer un coup
//   z.object({
//     type: z.literal('move'),
//     payload: z.object({
//       row: z.number().int().min(0),
//       col: z.number().int().min(0),
//     }),
//   }),
//   // Message: Quitter la partie
//   z.object({
//     type: z.literal('leave'),
//   }),
// ]);

// // ============================================================================
// // Enregistrement des Routes
// // ============================================================================

// /**
//  * Enregistre toutes les routes liées au jeu (REST + WebSocket)
//  * @param fastify - Instance Fastify
//  */
// export async function registerGameRoutes(fastify: FastifyInstance): Promise<void> {
//   // Récupérer l'instance singleton du gestionnaire de salles
//   const gameManager = GameManager.getInstance();

//   // ==========================================================================
//   // REST API - POST /api/game/create
//   // ==========================================================================

//   /**
//    * Endpoint REST: Créer une nouvelle partie
//    *
//    * Nécessite authentification JWT
//    *
//    * Body: { mode: '1v1' | '1v1v1' }
//    * Response: { statusCode: 200, data: { roomId: string, mode: string } }
//    */
//   fastify.withTypeProvider<ZodTypeProvider>().post(
//     '/api/game/create',
//     {
//       onRequest: [fastify.authenticate], // Middleware d'authentification
//       schema: {
//         body: createGameSchema,
//       },
//     },
//     async (request, reply) => {
//       const user = request.user as JwtPayload;
//       const { mode } = request.body;

//       // Créer la salle via GameManager
//       const room = gameManager.createRoom(mode, user.id);

//       return reply.send({
//         statusCode: 200,
//         data: {
//           roomId: room.roomId,
//           mode: room.mode,
//         },
//       });
//     }
//   );

//   // ==========================================================================
//   // REST API - GET /api/game/rooms
//   // ==========================================================================

//   /**
//    * Endpoint REST: Lister les salles disponibles
//    *
//    * Nécessite authentification JWT
//    *
//    * Response: { statusCode: 200, data: { rooms: Array<{roomId, mode, players, maxPlayers}> } }
//    *
//    * 🔴 DÉPENDANCE BD (Frontend): Utilisé par GameLobbyPage
//    */
//   fastify.withTypeProvider<ZodTypeProvider>().get(
//     '/api/game/rooms',
//     {
//       onRequest: [fastify.authenticate],
//     },
//     async (_, reply) => {
//       const rooms = gameManager.getAvailableRooms();

//       return reply.send({
//         statusCode: 200,
//         data: { rooms },
//       });
//     }
//   );

//   // ==========================================================================
//   // WebSocket - GET /ws/game/:roomId
//   // ==========================================================================

//   /**
//    * Endpoint WebSocket: Connexion à une salle de jeu
//    *
//    * Flux:
//    * 1. Authentification via cookie JWT
//    * 2. Vérification que la salle existe
//    * 3. Ajout du joueur à la salle
//    * 4. Envoi de l'état initial au joueur
//    * 5. Écoute des messages entrants (move, leave)
//    * 6. Gestion déconnexion/erreurs
//    *
//    * 🔴 DÉPENDANCE BD (Frontend): Utilisé par useGame.ts hook
//    */
//   fastify.get(
//     '/ws/game/:roomId',
//     { websocket: true },
//     async (socket: WebSocket, request) => {
//       const { roomId } = request.params as { roomId: string };
//       let user: JwtPayload | null = null;

//       // ======================================================================
//       // Étape 1: Authentification JWT via cookie
//       // ======================================================================

//       try {
//         const authToken = request.cookies.authToken;
//         if (!authToken) {
//           socket.send(JSON.stringify({ type: 'error', payload: { message: 'Unauthorized' } }));
//           socket.close();
//           return;
//         }

//         const cookieValue = fastify.unsignCookie(authToken);
//         if (!cookieValue.valid || !cookieValue.value) {
//           socket.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid token' } }));
//           socket.close();
//           return;
//         }

//         const payload = fastify.jwt.verify(cookieValue.value) as JwtPayload;
//         if (payload.typ !== 'access') {
//           socket.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid token type' } }));
//           socket.close();
//           return;
//         }

//         user = payload;
//       } catch (error) {
//         fastify.log.error(error);
//         socket.send(JSON.stringify({ type: 'error', payload: { message: 'Authentication failed' } }));
//         socket.close();
//         return;
//       }

//       // ======================================================================
//       // Étape 2: Vérifier que la salle existe
//       // ======================================================================

//       const room = gameManager.getRoom(roomId);
//       if (!room) {
//         socket.send(JSON.stringify({ type: 'error', payload: { message: 'Room not found' } }));
//         socket.close();
//         return;
//       }

//       // ======================================================================
//       // Étape 3: Ajouter le joueur à la salle
//       // ======================================================================

//       const joined = room.addPlayer(socket, user.id, user.username);
//       if (!joined) {
//         socket.send(JSON.stringify({ type: 'error', payload: { message: 'Room is full' } }));
//         socket.close();
//         return;
//       }

//       // ======================================================================
//       // Étape 4: Envoyer confirmation de connexion avec état initial
//       // 🔴 DÉPENDANCE YASSINE: room.getState() retourne GameState
//       // ======================================================================

//       const state = room.getState();
//       const playerIndex = state?.players.findIndex(p => p.userId === user!.id) ?? -1;

//       socket.send(JSON.stringify({
//         type: 'room_joined',
//         payload: {
//           roomId,
//           playerIndex,
//           state,
//         },
//       }));

//       // Notifier les autres joueurs qu'un nouveau joueur a rejoint
//       room.broadcast({
//         type: 'player_joined',
//         payload: {
//           userId: user.id,
//           username: user.username,
//         },
//       });

//       fastify.log.info({ userId: user.id, username: user.username, roomId }, 'User joined game room');

//       // ======================================================================
//       // Étape 5: Gérer les messages entrants du client
//       // ======================================================================

//       socket.on('message', async (rawData: Buffer | ArrayBuffer | Buffer[]) => {
//         try {
//           // Parser le message JSON
//           const data = JSON.parse(rawData.toString());

//           // Valider avec Zod
//           const parsed = gameClientMessageSchema.safeParse(data);

//           if (!parsed.success) {
//             socket.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid message format' } }));
//             return;
//           }

//           const message = parsed.data;

//           // Router selon le type de message
//           switch (message.type) {
//             case 'move':
//               // 🔴 DÉPENDANCE YASSINE: handleMove() utilise GameEngine
//               room.handleMove(user!.id, message.payload.row, message.payload.col);
//               break;

//             case 'leave':
//               socket.close();
//               break;
//           }
//         } catch (error) {
//           fastify.log.error(error);
//           socket.send(JSON.stringify({ type: 'error', payload: { message: 'Failed to process message' } }));
//         }
//       });

//       // ======================================================================
//       // Étape 6: Gérer la déconnexion du client
//       // ======================================================================

//       socket.on('close', (): void => {
//         fastify.log.info({ userId: user!.id, username: user!.username, roomId }, 'User left game room');

//         // Retirer le joueur de la salle
//         gameManager.leaveRoom(roomId, user!.id);

//         // Notifier les autres joueurs
//         const currentRoom = gameManager.getRoom(roomId);
//         if (currentRoom) {
//           currentRoom.broadcast({
//             type: 'player_left',
//             payload: {
//               userId: user!.id,
//               username: user!.username,
//               state: currentRoom.getState(),
//             },
//           });
//         }
//       });

//       // ======================================================================
//       // Étape 7: Gérer les erreurs WebSocket
//       // ======================================================================

//       socket.on('error', (error: Error): void => {
//         fastify.log.error(error, 'WebSocket error in game room');
//         gameManager.leaveRoom(roomId, user!.id);
//       });
//     }
//   );
// }
