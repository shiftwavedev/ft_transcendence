# Guide d'Implémentation - YAVIER (WebSocket & Synchronisation Temps Réel)

## Vue d'Ensemble

**Responsabilité principale**: Infrastructure WebSocket et gestion des salles de jeu en temps réel

**Objectif**: Créer un système de communication bidirectionnel permettant à plusieurs joueurs sur des appareils différents de jouer au Tic-Tac-Toe en temps réel avec gestion des déconnexions et reconnexions.

---

## Table des Matières

1. [Architecture WebSocket](#1-architecture-websocket)
2. [Priorité P0 - Fondations](#2-priorité-p0---fondations)
3. [Priorité P1 - Robustesse](#3-priorité-p1---robustesse)
4. [Priorité P2 - Optimisations](#4-priorité-p2---optimisations)
5. [Messages WebSocket](#5-messages-websocket)
6. [Planning d'Implémentation](#6-planning-dimplémentation)

---

## 1. Architecture WebSocket

```
┌─────────────────────────────────────────────────────────────┐
│  Frontend (Device A, B, C)                                   │
│  └── useGame.ts (hook WebSocket client)                     │
│      └── WebSocket: ws://host/ws/game/:roomId               │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Backend (Fastify)                                           │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  routes/game.ts                                       │   │
│  │  ├── POST /api/game/create (Créer salle)            │   │
│  │  ├── GET /api/game/rooms (Liste salles)             │   │
│  │  └── GET /ws/game/:roomId (WebSocket)               │   │
│  └──────────────────────────────────────────────────────┘   │
│                           │                                   │
│                           ▼                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  services/game/GameManager.ts (Singleton)            │   │
│  │  └── Gère toutes les GameRooms                       │   │
│  └──────────────────────────────────────────────────────┘   │
│                           │                                   │
│                           ▼                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  services/game/GameRoom.ts                           │   │
│  │  ├── Gestion joueurs connectés                       │   │
│  │  ├── Broadcast messages                              │   │
│  │  ├── Gestion déconnexions/reconnexions              │   │
│  │  └── Interface avec GameEngine                       │ ◄─┐│
│  └──────────────────────────────────────────────────────┘   ││
└─────────────────────────────────────────────────────────────┘│
                                                                │
┌───────────────────────────────────────────────────────────┐ │
│ 🔴 DÉPENDANCE YASSINE (Backend & Logique de Jeu)          │ │
│ services/game/GameEngine.ts                               │ │
│ services/game/TicTacToe2Players.ts                        │─┘
│ services/game/TicTacToe3Players.ts                        │
└───────────────────────────────────────────────────────────┘
```

---

## 2. Priorité P0 - Fondations

### Semaine 1: Infrastructure de base

---

### 📁 2.1 GameRoom.ts

**Fichier**: `apps/backend/src/services/game/GameRoom.ts`

**Description**: Classe qui gère une salle de jeu individuelle avec ses joueurs connectés, la communication WebSocket, et l'intégration avec le moteur de jeu.

**Code complet avec commentaires**:

```typescript
// apps/backend/src/services/game/GameRoom.ts

import type { WebSocket } from '@fastify/websocket';

// 🔴 DÉPENDANCE YASSINE: Import des classes du moteur de jeu
import { GameEngine, GameState, PlayerInfo } from './GameEngine.js';
import { TicTacToe2Players } from './TicTacToe2Players.js';
import { TicTacToe3Players } from './TicTacToe3Players.js';

export type GameMode = '1v1' | '1v1v1';

/**
 * Représente un joueur connecté à une salle
 */
interface ConnectedPlayer {
  socket: WebSocket;      // Connexion WebSocket du joueur
  userId: number;         // ID unique du joueur
  username: string;       // Nom d'affichage
}

/**
 * GameRoom - Gère une salle de jeu individuelle
 *
 * Responsabilités:
 * - Gérer les joueurs connectés (ajout, suppression)
 * - Diffuser (broadcast) les messages à tous les joueurs
 * - Communiquer avec le moteur de jeu (GameEngine)
 * - Démarrer et terminer les parties
 */
export class GameRoom {
  public readonly roomId: string;
  public readonly mode: GameMode;
  public readonly maxPlayers: number;

  // 🔴 DÉPENDANCE YASSINE: Instance du moteur de jeu (TicTacToe2Players ou TicTacToe3Players)
  private engine: GameEngine | null = null;

  private players: Map<number, ConnectedPlayer> = new Map();
  private creatorId: number;

  /**
   * Constructeur - Initialise une nouvelle salle de jeu
   * @param roomId - Identifiant unique de la salle
   * @param mode - Mode de jeu ('1v1' ou '1v1v1')
   * @param creatorId - ID de l'utilisateur qui a créé la salle
   */
  constructor(roomId: string, mode: GameMode, creatorId: number) {
    this.roomId = roomId;
    this.mode = mode;
    this.maxPlayers = mode === '1v1' ? 2 : 3;
    this.creatorId = creatorId;
  }

  /**
   * Ajoute un joueur à la salle
   * @param socket - WebSocket du joueur
   * @param userId - ID du joueur
   * @param username - Nom du joueur
   * @returns true si ajouté avec succès, false si salle pleine ou joueur déjà présent
   */
  addPlayer(socket: WebSocket, userId: number, username: string): boolean {
    // Vérifier si la salle est pleine
    if (this.players.size >= this.maxPlayers) return false;

    // Vérifier si le joueur est déjà dans la salle
    if (this.players.has(userId)) return false;

    // Ajouter le joueur
    this.players.set(userId, { socket, userId, username });

    // Démarrer la partie si tous les joueurs sont présents
    if (this.players.size === this.maxPlayers) {
      this.startGame();
    }

    return true;
  }

  /**
   * Retire un joueur de la salle
   * @param userId - ID du joueur à retirer
   */
  removePlayer(userId: number): void {
    this.players.delete(userId);

    // Marquer le joueur comme déconnecté dans l'état du jeu
    // 🔴 DÉPENDANCE YASSINE: Utilise GameEngine.getState()
    if (this.engine) {
      const state = this.engine.getState();
      const player = state.players.find(p => p.userId === userId);
      if (player) {
        player.connected = false;
      }
    }
  }

  /**
   * Démarre la partie une fois que tous les joueurs sont présents
   * 🔴 DÉPENDANCE YASSINE: Instancie TicTacToe2Players ou TicTacToe3Players
   */
  private startGame(): void {
    const playerList = Array.from(this.players.values());

    // Créer l'instance du moteur de jeu selon le mode
    if (this.mode === '1v1') {
      // 🔴 DÉPENDANCE YASSINE: TicTacToe2Players
      this.engine = new TicTacToe2Players(
        playerList[0].userId, playerList[0].username,
        playerList[1].userId, playerList[1].username
      );
    } else {
      // 🔴 DÉPENDANCE YASSINE: TicTacToe3Players
      this.engine = new TicTacToe3Players(
        playerList[0].userId, playerList[0].username,
        playerList[1].userId, playerList[1].username,
        playerList[2].userId, playerList[2].username
      );
    }

    // Diffuser l'événement de début de partie
    this.broadcastState('game_start');
  }

  /**
   * Traite un coup d'un joueur
   * @param userId - ID du joueur qui joue
   * @param row - Ligne du coup (0-indexed)
   * @param col - Colonne du coup (0-indexed)
   *
   * 🔴 DÉPENDANCE YASSINE: Appelle GameEngine.makeMove()
   */
  handleMove(userId: number, row: number, col: number): void {
    if (!this.engine) return;

    try {
      // 🔴 DÉPENDANCE YASSINE: makeMove() valide et applique le coup
      const newState = this.engine.makeMove(userId, row, col);

      // Diffuser le nouvel état à tous les joueurs
      this.broadcastState('game_update');

      // Vérifier si la partie est terminée
      // 🔴 DÉPENDANCE YASSINE: isGameOver()
      if (this.engine.isGameOver()) {
        this.broadcastState('game_end');
      }
    } catch (error) {
      // Coup invalide - notifier uniquement le joueur concerné
      const player = this.players.get(userId);
      if (player) {
        this.sendToPlayer(player.socket, {
          type: 'error',
          payload: { message: 'Invalid move' }
        });
      }
    }
  }

  /**
   * Récupère l'état actuel du jeu
   * @returns L'état du jeu ou null si pas encore démarré
   *
   * 🔴 DÉPENDANCE YASSINE: GameEngine.getState()
   */
  getState(): GameState | null {
    return this.engine?.getState() ?? null;
  }

  /**
   * Retourne le nombre de joueurs actuellement connectés
   */
  getPlayerCount(): number {
    return this.players.size;
  }

  /**
   * Vérifie si la salle attend encore des joueurs
   */
  isWaitingForPlayers(): boolean {
    return this.players.size < this.maxPlayers;
  }

  /**
   * Diffuse l'état du jeu à tous les joueurs connectés
   * @param eventType - Type d'événement ('game_start', 'game_update', 'game_end')
   */
  private broadcastState(eventType: string): void {
    const message = {
      type: eventType,
      payload: {
        roomId: this.roomId,
        state: this.engine?.getState(),
      }
    };

    const data = JSON.stringify(message);
    for (const [, player] of this.players) {
      if (player.socket.readyState === 1) { // 1 = OPEN
        player.socket.send(data);
      }
    }
  }

  /**
   * Diffuse un message personnalisé à tous les joueurs
   * @param message - Objet message à envoyer
   */
  broadcast(message: object): void {
    const data = JSON.stringify(message);
    for (const [, player] of this.players) {
      if (player.socket.readyState === 1) {
        player.socket.send(data);
      }
    }
  }

  /**
   * Envoie un message à un joueur spécifique
   * @param socket - WebSocket du joueur
   * @param message - Objet message à envoyer
   */
  private sendToPlayer(socket: WebSocket, message: object): void {
    if (socket.readyState === 1) {
      socket.send(JSON.stringify(message));
    }
  }
}
```

---

### 📁 2.2 GameManager.ts

**Fichier**: `apps/backend/src/services/game/GameManager.ts`

**Description**: Singleton qui gère toutes les salles de jeu actives. Point d'entrée central pour créer, rejoindre, et quitter des salles.

**Code complet avec commentaires**:

```typescript
// apps/backend/src/services/game/GameManager.ts

import type { WebSocket } from '@fastify/websocket';
import { GameRoom, GameMode } from './GameRoom.js';
import { randomUUID } from 'crypto';

/**
 * GameManager - Singleton qui gère toutes les salles de jeu
 *
 * Responsabilités:
 * - Créer de nouvelles salles avec ID unique
 * - Récupérer une salle existante
 * - Gérer l'ajout/suppression de joueurs dans les salles
 * - Nettoyer les salles vides
 * - Lister les salles disponibles pour le lobby
 */
export class GameManager {
  private static instance: GameManager;

  // Map de toutes les salles actives (roomId -> GameRoom)
  private rooms: Map<string, GameRoom> = new Map();

  /**
   * Constructeur privé (pattern Singleton)
   */
  private constructor() {}

  /**
   * Récupère l'instance unique du GameManager
   * @returns L'instance singleton
   */
  static getInstance(): GameManager {
    if (!GameManager.instance) {
      GameManager.instance = new GameManager();
    }
    return GameManager.instance;
  }

  /**
   * Crée une nouvelle salle de jeu
   * @param mode - Mode de jeu ('1v1' ou '1v1v1')
   * @param creatorId - ID de l'utilisateur créateur
   * @returns La nouvelle GameRoom créée
   */
  createRoom(mode: GameMode, creatorId: number): GameRoom {
    // Générer un ID unique court (ex: "A3F8B2C1")
    const roomId = randomUUID().slice(0, 8).toUpperCase();

    // Créer la salle
    const room = new GameRoom(roomId, mode, creatorId);

    // Stocker dans la Map
    this.rooms.set(roomId, room);

    return room;
  }

  /**
   * Récupère une salle existante par son ID
   * @param roomId - ID de la salle
   * @returns La GameRoom ou undefined si non trouvée
   */
  getRoom(roomId: string): GameRoom | undefined {
    return this.rooms.get(roomId);
  }

  /**
   * Ajoute un joueur à une salle existante
   * @param roomId - ID de la salle
   * @param socket - WebSocket du joueur
   * @param userId - ID du joueur
   * @param username - Nom du joueur
   * @returns true si ajouté avec succès, false sinon
   */
  joinRoom(roomId: string, socket: WebSocket, userId: number, username: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    return room.addPlayer(socket, userId, username);
  }

  /**
   * Retire un joueur d'une salle
   * @param roomId - ID de la salle
   * @param userId - ID du joueur
   */
  leaveRoom(roomId: string, userId: number): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.removePlayer(userId);

      // Supprimer la salle si elle est vide
      if (room.getPlayerCount() === 0) {
        this.rooms.delete(roomId);
      }
    }
  }

  /**
   * Liste toutes les salles disponibles (en attente de joueurs)
   * @param mode - Filtrer par mode (optionnel)
   * @returns Tableau des salles disponibles avec leurs infos
   *
   * 🔴 DÉPENDANCE BD (Frontend): Utilisé par GameLobbyPage pour afficher les salles
   */
  getAvailableRooms(mode?: GameMode): { roomId: string; mode: GameMode; players: number; maxPlayers: number }[] {
    const available: { roomId: string; mode: GameMode; players: number; maxPlayers: number }[] = [];

    for (const [roomId, room] of this.rooms) {
      // Ne lister que les salles en attente de joueurs
      if (room.isWaitingForPlayers()) {
        // Filtrer par mode si spécifié
        if (!mode || room.mode === mode) {
          available.push({
            roomId,
            mode: room.mode,
            players: room.getPlayerCount(),
            maxPlayers: room.maxPlayers,
          });
        }
      }
    }

    return available;
  }

  /**
   * Supprime une salle (utilisé pour le nettoyage)
   * @param roomId - ID de la salle à supprimer
   */
  deleteRoom(roomId: string): void {
    this.rooms.delete(roomId);
  }
}
```

---

### 📁 2.3 Route WebSocket

**Fichier**: `apps/backend/src/routes/game.ts`

**Description**: Endpoints REST et WebSocket pour la gestion des parties. Gère l'authentification JWT et la communication bidirectionnelle.

**Code complet avec commentaires**:

```typescript
// apps/backend/src/routes/game.ts

import type { WebSocket } from '@fastify/websocket';
import type { JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { GameManager } from '../services/game/GameManager.js';

// ============================================================================
// Schémas de Validation Zod
// ============================================================================

/**
 * Schéma pour la création d'une partie
 */
const createGameSchema = z.object({
  mode: z.enum(['1v1', '1v1v1']),
});

/**
 * Schéma pour valider les messages envoyés par les clients WebSocket
 * Utilise discriminatedUnion sur le champ 'type' pour typage précis
 */
const gameClientMessageSchema = z.discriminatedUnion('type', [
  // Message: Jouer un coup
  z.object({
    type: z.literal('move'),
    payload: z.object({
      row: z.number().int().min(0),
      col: z.number().int().min(0),
    }),
  }),
  // Message: Quitter la partie
  z.object({
    type: z.literal('leave'),
  }),
]);

// ============================================================================
// Enregistrement des Routes
// ============================================================================

/**
 * Enregistre toutes les routes liées au jeu (REST + WebSocket)
 * @param fastify - Instance Fastify
 */
export async function registerGameRoutes(fastify: FastifyInstance): Promise<void> {
  // Récupérer l'instance singleton du gestionnaire de salles
  const gameManager = GameManager.getInstance();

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
      },
    },
    async (request, reply) => {
      const user = request.user as JwtPayload;
      const { mode } = request.body;

      // Créer la salle via GameManager
      const room = gameManager.createRoom(mode, user.id);

      return reply.send({
        statusCode: 200,
        data: {
          roomId: room.roomId,
          mode: room.mode,
        },
      });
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
  fastify.get(
    '/ws/game/:roomId',
    { websocket: true },
    async (socket: WebSocket, request) => {
      const { roomId } = request.params as { roomId: string };
      let user: JwtPayload | null = null;

      // ======================================================================
      // Étape 1: Authentification JWT via cookie
      // ======================================================================

      try {
        const authToken = request.cookies.authToken;
        if (!authToken) {
          socket.send(JSON.stringify({ type: 'error', payload: { message: 'Unauthorized' } }));
          socket.close();
          return;
        }

        const cookieValue = fastify.unsignCookie(authToken);
        if (!cookieValue.valid || !cookieValue.value) {
          socket.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid token' } }));
          socket.close();
          return;
        }

        const payload = fastify.jwt.verify(cookieValue.value) as JwtPayload;
        if (payload.typ !== 'access') {
          socket.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid token type' } }));
          socket.close();
          return;
        }

        user = payload;
      } catch (error) {
        fastify.log.error(error);
        socket.send(JSON.stringify({ type: 'error', payload: { message: 'Authentication failed' } }));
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
      const playerIndex = state?.players.findIndex(p => p.userId === user!.id) ?? -1;

      socket.send(JSON.stringify({
        type: 'room_joined',
        payload: {
          roomId,
          playerIndex,
          state,
        },
      }));

      // Notifier les autres joueurs qu'un nouveau joueur a rejoint
      room.broadcast({
        type: 'player_joined',
        payload: {
          userId: user.id,
          username: user.username,
        },
      });

      fastify.log.info({ userId: user.id, username: user.username, roomId }, 'User joined game room');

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
            socket.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid message format' } }));
            return;
          }

          const message = parsed.data;

          // Router selon le type de message
          switch (message.type) {
            case 'move':
              // 🔴 DÉPENDANCE YASSINE: handleMove() utilise GameEngine
              room.handleMove(user!.id, message.payload.row, message.payload.col);
              break;

            case 'leave':
              socket.close();
              break;
          }
        } catch (error) {
          fastify.log.error(error);
          socket.send(JSON.stringify({ type: 'error', payload: { message: 'Failed to process message' } }));
        }
      });

      // ======================================================================
      // Étape 6: Gérer la déconnexion du client
      // ======================================================================

      socket.on('close', (): void => {
        fastify.log.info({ userId: user!.id, username: user!.username, roomId }, 'User left game room');

        // Retirer le joueur de la salle
        gameManager.leaveRoom(roomId, user!.id);

        // Notifier les autres joueurs
        const currentRoom = gameManager.getRoom(roomId);
        if (currentRoom) {
          currentRoom.broadcast({
            type: 'player_left',
            payload: {
              userId: user!.id,
              username: user!.username,
              state: currentRoom.getState(),
            },
          });
        }
      });

      // ======================================================================
      // Étape 7: Gérer les erreurs WebSocket
      // ======================================================================

      socket.on('error', (error: Error): void => {
        fastify.log.error(error, 'WebSocket error in game room');
        gameManager.leaveRoom(roomId, user!.id);
      });
    }
  );
}
```

**🔴 Point d'intégration avec YASSINE**:
- La route WebSocket utilise `GameRoom.handleMove()` qui appelle `GameEngine.makeMove()`
- L'état du jeu (`GameState`) provient de `GameEngine.getState()`

**🔴 Point d'intégration avec BD**:
- Le frontend utilise le hook `useGame.ts` qui se connecte à `/ws/game/:roomId`
- La route `/api/game/rooms` alimente le composant `GameLobbyPage.tsx`

---

## 3. Priorité P1 - Robustesse

### Semaine 2: Gestion des déconnexions et types partagés

---

### 📁 3.1 Gestion des Déconnexions/Reconnexions

**Fichier**: Extension de `apps/backend/src/services/game/GameRoom.ts`

**Description**: Ajouter la gestion avancée des déconnexions avec timeout de reconnexion de 30 secondes.

**Code à ajouter dans GameRoom.ts**:

```typescript
// Dans GameRoom.ts - Ajouter ces propriétés et méthodes

/**
 * Timeout en millisecondes avant d'abandonner un joueur déconnecté
 */
private static RECONNECT_TIMEOUT_MS = 30000; // 30 secondes

/**
 * Map pour stocker les timeouts de reconnexion (userId -> NodeJS.Timeout)
 */
private reconnectTimers: Map<number, NodeJS.Timeout> = new Map();

/**
 * Gère la déconnexion d'un joueur sans le retirer immédiatement
 *
 * Flux:
 * 1. Marquer le joueur comme déconnecté dans l'état
 * 2. Notifier les autres joueurs
 * 3. Démarrer un timer de 30 secondes
 * 4. Si le joueur ne se reconnecte pas, l'abandonner automatiquement
 *
 * @param userId - ID du joueur déconnecté
 */
handlePlayerDisconnect(userId: number): void {
  // 🔴 DÉPENDANCE YASSINE: Accès à GameEngine.getState()
  if (!this.engine) return;

  const state = this.engine.getState();
  const player = state.players.find(p => p.userId === userId);

  if (!player) return;

  // Marquer comme déconnecté dans l'état du jeu
  player.connected = false;

  // Calculer la deadline de reconnexion
  const reconnectDeadline = Date.now() + GameRoom.RECONNECT_TIMEOUT_MS;

  // Notifier les autres joueurs
  this.broadcast({
    type: 'player_disconnected',
    payload: {
      userId,
      username: player.username,
      reconnectDeadline, // Timestamp absolu pour affichage countdown
    },
  });

  // Démarrer le timer d'abandon automatique
  const timer = setTimeout(() => {
    // Si toujours déconnecté après 30s, abandonner
    if (!this.players.has(userId) || !player.connected) {
      this.handlePlayerAbandon(userId);
    }
  }, GameRoom.RECONNECT_TIMEOUT_MS);

  this.reconnectTimers.set(userId, timer);
}

/**
 * Reconnecte un joueur à la salle après une déconnexion
 *
 * Flux:
 * 1. Vérifier que le joueur existait dans la partie
 * 2. Annuler le timer d'abandon
 * 3. Mettre à jour le socket
 * 4. Marquer comme reconnecté dans l'état
 * 5. Renvoyer l'état complet au joueur
 * 6. Notifier les autres
 *
 * @param socket - Nouveau WebSocket du joueur
 * @param userId - ID du joueur
 * @returns true si reconnexion réussie, false sinon
 *
 * 🔴 DÉPENDANCE YASSINE: Utilise GameEngine.getState()
 */
handlePlayerReconnect(socket: WebSocket, userId: number): boolean {
  // Vérifier si le joueur était dans la partie
  if (!this.engine) return false;

  const state = this.engine.getState();
  const player = state.players.find(p => p.userId === userId);

  if (!player) return false;

  // Annuler le timer d'abandon
  const timer = this.reconnectTimers.get(userId);
  if (timer) {
    clearTimeout(timer);
    this.reconnectTimers.delete(userId);
  }

  // Mettre à jour le socket et marquer comme connecté
  const connectedPlayer = this.players.get(userId);
  if (connectedPlayer) {
    connectedPlayer.socket = socket;
  } else {
    // Recréer l'entrée si elle avait été supprimée
    this.players.set(userId, {
      socket,
      userId,
      username: player.username,
    });
  }

  player.connected = true;

  // Renvoyer l'état complet au joueur reconnecté
  socket.send(JSON.stringify({
    type: 'reconnected',
    payload: {
      state: this.engine.getState(),
    },
  }));

  // Notifier les autres joueurs
  this.broadcast({
    type: 'player_reconnected',
    payload: {
      userId,
      username: player.username,
    },
  });

  return true;
}

/**
 * Gère l'abandon définitif d'un joueur (après timeout)
 *
 * Flux:
 * 1. Marquer la partie comme abandonnée
 * 2. Déterminer le gagnant par forfait (joueur(s) restant(s))
 * 3. Notifier tous les joueurs
 * 4. Nettoyer les ressources
 *
 * @param userId - ID du joueur qui abandonne
 *
 * 🔴 DÉPENDANCE YASSINE: Modifie GameState
 */
handlePlayerAbandon(userId: number): void {
  if (!this.engine) return;

  // Récupérer l'état actuel
  // 🔴 DÉPENDANCE YASSINE: GameEngine.getState()
  const state = this.engine.getState();

  // Marquer comme abandonnée
  state.status = 'abandoned';

  // Déterminer le gagnant par forfait
  const remainingPlayers = state.players.filter(p => p.userId !== userId && p.connected);

  if (remainingPlayers.length === 1) {
    // Un seul joueur reste connecté = il gagne
    state.winner = state.players.findIndex(p => p.userId === remainingPlayers[0].userId);
  } else if (remainingPlayers.length > 1) {
    // Plusieurs joueurs restent = match nul par abandon
    state.winner = null;
  }

  // Diffuser la fin de partie
  this.broadcast({
    type: 'game_end',
    payload: {
      reason: 'abandon',
      state,
    },
  });

  // Nettoyer
  this.players.delete(userId);

  const timer = this.reconnectTimers.get(userId);
  if (timer) {
    clearTimeout(timer);
    this.reconnectTimers.delete(userId);
  }
}
```

**Modification nécessaire dans routes/game.ts**:

```typescript
// Dans registerGameRoutes(), socket.on('close') event:

socket.on('close', (): void => {
  fastify.log.info({ userId: user!.id, username: user!.username, roomId }, 'User disconnected from game');

  // Au lieu de retirer immédiatement, gérer la déconnexion avec reconnexion possible
  const currentRoom = gameManager.getRoom(roomId);
  if (currentRoom) {
    currentRoom.handlePlayerDisconnect(user!.id);

    // Si la partie n'a pas encore commencé, retirer directement
    const state = currentRoom.getState();
    if (!state || state.status === 'waiting') {
      gameManager.leaveRoom(roomId, user!.id);
    }
  }
});
```

---

### 📁 3.2 Shared Types (Schémas Zod)

**Fichier**: `packages/shared-types/src/schemas/game.ts`

**Description**: Définir les schémas Zod partagés entre frontend et backend pour garantir la cohérence des messages WebSocket.

**Code complet avec commentaires**:

```typescript
// packages/shared-types/src/schemas/game.ts

import { z } from 'zod';

// ============================================================================
// Types de Base
// ============================================================================

/**
 * Mode de jeu
 */
export const gameModeSchema = z.enum(['1v1', '1v1v1']);
export type GameMode = z.infer<typeof gameModeSchema>;

/**
 * Statut d'une partie
 */
export const gameStatusSchema = z.enum(['waiting', 'playing', 'finished', 'abandoned']);
export type GameStatus = z.infer<typeof gameStatusSchema>;

/**
 * Symbole d'un joueur
 */
export const playerSymbolSchema = z.enum(['X', 'O', 'Y']);
export type PlayerSymbol = z.infer<typeof playerSymbolSchema>;

/**
 * Valeur d'une cellule du plateau
 */
export const cellValueSchema = z.union([playerSymbolSchema, z.null()]);
export type CellValue = z.infer<typeof cellValueSchema>;

// ============================================================================
// Schémas des Objets Métier
// ============================================================================

/**
 * Informations sur un joueur
 */
export const playerInfoSchema = z.object({
  userId: z.number(),
  username: z.string(),
  symbol: playerSymbolSchema,
  connected: z.boolean(),
});
export type PlayerInfo = z.infer<typeof playerInfoSchema>;

/**
 * Historique d'un coup
 */
export const gameMoveSchema = z.object({
  playerId: z.number(),
  row: z.number(),
  col: z.number(),
  timestamp: z.number(),
});
export type GameMove = z.infer<typeof gameMoveSchema>;

/**
 * État complet d'une partie
 *
 * 🔴 DÉPENDANCE YASSINE: Cette structure doit correspondre à GameEngine.GameState
 */
export const gameStateSchema = z.object({
  board: z.array(z.array(cellValueSchema)),
  currentPlayer: z.number(),
  players: z.array(playerInfoSchema),
  status: gameStatusSchema,
  winner: z.number().nullable(),
  winningLine: z.array(z.tuple([z.number(), z.number()])).nullable(),
  moveHistory: z.array(gameMoveSchema),
  createdAt: z.number(),
  lastMoveAt: z.number(),
});
export type GameState = z.infer<typeof gameStateSchema>;

// ============================================================================
// Messages WebSocket - Client vers Serveur
// ============================================================================

/**
 * Message: Jouer un coup
 */
export const moveMessageSchema = z.object({
  type: z.literal('move'),
  payload: z.object({
    row: z.number().int().min(0),
    col: z.number().int().min(0),
  }),
});

/**
 * Message: Quitter la partie
 */
export const leaveMessageSchema = z.object({
  type: z.literal('leave'),
});

/**
 * Union de tous les messages client → serveur
 */
export const clientMessageSchema = z.discriminatedUnion('type', [
  moveMessageSchema,
  leaveMessageSchema,
]);
export type ClientMessage = z.infer<typeof clientMessageSchema>;

// ============================================================================
// Messages WebSocket - Serveur vers Client
// ============================================================================

/**
 * Message: Confirmation d'entrée dans la salle
 *
 * 🔴 DÉPENDANCE BD (Frontend): Utilisé dans useGame.ts
 */
export const roomJoinedMessageSchema = z.object({
  type: z.literal('room_joined'),
  payload: z.object({
    roomId: z.string(),
    playerIndex: z.number(),
    state: gameStateSchema.nullable(),
  }),
});

/**
 * Message: Un joueur a rejoint la salle
 */
export const playerJoinedMessageSchema = z.object({
  type: z.literal('player_joined'),
  payload: z.object({
    userId: z.number(),
    username: z.string(),
  }),
});

/**
 * Message: Début de la partie
 */
export const gameStartMessageSchema = z.object({
  type: z.literal('game_start'),
  payload: z.object({
    roomId: z.string(),
    state: gameStateSchema,
  }),
});

/**
 * Message: Mise à jour de l'état du jeu (après un coup)
 */
export const gameUpdateMessageSchema = z.object({
  type: z.literal('game_update'),
  payload: z.object({
    roomId: z.string(),
    state: gameStateSchema,
  }),
});

/**
 * Message: Fin de la partie
 */
export const gameEndMessageSchema = z.object({
  type: z.literal('game_end'),
  payload: z.object({
    roomId: z.string(),
    state: gameStateSchema,
    reason: z.string().optional(),
  }),
});

/**
 * Message: Un joueur s'est déconnecté
 */
export const playerDisconnectedMessageSchema = z.object({
  type: z.literal('player_disconnected'),
  payload: z.object({
    userId: z.number(),
    username: z.string(),
    reconnectDeadline: z.number(), // Timestamp
  }),
});

/**
 * Message: Un joueur s'est reconnecté
 */
export const playerReconnectedMessageSchema = z.object({
  type: z.literal('player_reconnected'),
  payload: z.object({
    userId: z.number(),
    username: z.string(),
  }),
});

/**
 * Message: Un joueur a quitté la salle
 */
export const playerLeftMessageSchema = z.object({
  type: z.literal('player_left'),
  payload: z.object({
    userId: z.number(),
    username: z.string(),
    state: gameStateSchema.nullable(),
  }),
});

/**
 * Message: Reconnexion réussie
 */
export const reconnectedMessageSchema = z.object({
  type: z.literal('reconnected'),
  payload: z.object({
    state: gameStateSchema,
  }),
});

/**
 * Message: Erreur
 */
export const errorMessageSchema = z.object({
  type: z.literal('error'),
  payload: z.object({
    message: z.string(),
  }),
});

/**
 * Union de tous les messages serveur → client
 *
 * 🔴 DÉPENDANCE BD (Frontend): Utilisé dans useGame.ts pour typer les messages reçus
 */
export const serverMessageSchema = z.discriminatedUnion('type', [
  roomJoinedMessageSchema,
  playerJoinedMessageSchema,
  gameStartMessageSchema,
  gameUpdateMessageSchema,
  gameEndMessageSchema,
  playerDisconnectedMessageSchema,
  playerReconnectedMessageSchema,
  playerLeftMessageSchema,
  reconnectedMessageSchema,
  errorMessageSchema,
]);
export type ServerMessage = z.infer<typeof serverMessageSchema>;
```

**Export dans le package shared-types**:

```typescript
// packages/shared-types/src/index.ts

// Ajouter ces exports
export * from './schemas/game.js';
```

---

## 4. Priorité P2 - Optimisations

### Semaine 3: Heartbeat, tests, et améliorations

---

### 📁 4.1 Heartbeat/Ping-Pong (Keep-Alive)

**Description**: Implémenter un mécanisme de heartbeat pour détecter les connexions mortes et éviter les zombies.

**Code à ajouter dans GameRoom.ts**:

```typescript
// Dans GameRoom.ts

/**
 * Intervalle de ping en millisecondes
 */
private static HEARTBEAT_INTERVAL_MS = 15000; // 15 secondes

/**
 * Timeout pour considérer une connexion morte (pas de pong reçu)
 */
private static HEARTBEAT_TIMEOUT_MS = 25000; // 25 secondes

/**
 * Map des derniers pongs reçus (userId -> timestamp)
 */
private lastPongReceived: Map<number, number> = new Map();

/**
 * Interval pour envoyer les pings
 */
private heartbeatInterval: NodeJS.Timeout | null = null;

/**
 * Démarre le système de heartbeat pour tous les joueurs
 * À appeler après startGame()
 */
startHeartbeat(): void {
  this.heartbeatInterval = setInterval(() => {
    const now = Date.now();

    for (const [userId, player] of this.players) {
      // Vérifier si le joueur est toujours vivant
      const lastPong = this.lastPongReceived.get(userId) ?? now;
      const timeSinceLastPong = now - lastPong;

      if (timeSinceLastPong > GameRoom.HEARTBEAT_TIMEOUT_MS) {
        // Connexion morte détectée
        console.log(`💀 Heartbeat timeout for user ${userId}`);
        this.handlePlayerDisconnect(userId);
        continue;
      }

      // Envoyer un ping
      if (player.socket.readyState === 1) {
        player.socket.send(JSON.stringify({ type: 'ping', payload: { timestamp: now } }));
      }
    }
  }, GameRoom.HEARTBEAT_INTERVAL_MS);
}

/**
 * Arrête le heartbeat (à appeler quand la partie se termine)
 */
stopHeartbeat(): void {
  if (this.heartbeatInterval) {
    clearInterval(this.heartbeatInterval);
    this.heartbeatInterval = null;
  }
}

/**
 * Enregistre la réception d'un pong d'un joueur
 * @param userId - ID du joueur
 */
handlePong(userId: number): void {
  this.lastPongReceived.set(userId, Date.now());
}
```

**Modification dans routes/game.ts pour gérer le pong**:

```typescript
// Dans registerGameRoutes(), ajouter dans le switch du message handler:

switch (message.type) {
  case 'move':
    room.handleMove(user!.id, message.payload.row, message.payload.col);
    break;

  case 'leave':
    socket.close();
    break;

  case 'pong':
    // Enregistrer la réception du pong
    room.handlePong(user!.id);
    break;
}
```

**Schéma Zod à ajouter dans shared-types**:

```typescript
// Dans packages/shared-types/src/schemas/game.ts

// Messages client → serveur
export const pongMessageSchema = z.object({
  type: z.literal('pong'),
});

// Mettre à jour clientMessageSchema
export const clientMessageSchema = z.discriminatedUnion('type', [
  moveMessageSchema,
  leaveMessageSchema,
  pongMessageSchema, // AJOUTER
]);

// Messages serveur → client
export const pingMessageSchema = z.object({
  type: z.literal('ping'),
  payload: z.object({
    timestamp: z.number(),
  }),
});

// Mettre à jour serverMessageSchema
export const serverMessageSchema = z.discriminatedUnion('type', [
  roomJoinedMessageSchema,
  playerJoinedMessageSchema,
  gameStartMessageSchema,
  gameUpdateMessageSchema,
  gameEndMessageSchema,
  playerDisconnectedMessageSchema,
  playerReconnectedMessageSchema,
  playerLeftMessageSchema,
  reconnectedMessageSchema,
  errorMessageSchema,
  pingMessageSchema, // AJOUTER
]);
```

**🔴 Point d'intégration avec BD (Frontend)**:
- Le hook `useGame.ts` doit écouter les messages `ping` et répondre avec `pong`

---

### 📁 4.2 Tests d'Intégration WebSocket

**Fichier**: `apps/backend/tests/routes/game.test.ts`

**Description**: Tests end-to-end de la communication WebSocket.

**Code des tests**:

```typescript
// apps/backend/tests/routes/game.test.ts

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { WebSocket } from 'ws';
import { build } from '../helper.js';
import type { FastifyInstance } from 'fastify';

/**
 * Tests d'intégration pour les routes WebSocket du jeu
 *
 * Scénarios testés:
 * - Connexion à une salle
 * - Envoi de coups
 * - Déconnexion/reconnexion
 * - Messages broadcast
 * - Gestion erreurs
 */
describe('Game WebSocket Routes', () => {
  let app: FastifyInstance;
  let authToken: string;
  let roomId: string;

  beforeAll(async () => {
    app = await build();

    // Créer un utilisateur et obtenir un token
    const registerRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        username: 'player1',
        email: 'player1@test.com',
        password: 'Password123!',
      },
    });

    const cookies = registerRes.cookies;
    authToken = cookies.find(c => c.name === 'authToken')?.value ?? '';

    // Créer une salle
    const createRoomRes = await app.inject({
      method: 'POST',
      url: '/api/game/create',
      cookies: { authToken },
      payload: { mode: '1v1' },
    });

    const createData = JSON.parse(createRoomRes.payload);
    roomId = createData.data.roomId;
  });

  afterAll(async () => {
    await app.close();
  });

  /**
   * Test: Connexion réussie à une salle
   */
  it('should connect to a game room via WebSocket', async () => {
    const wsUrl = `ws://localhost:${app.server.address().port}/ws/game/${roomId}`;
    const ws = new WebSocket(wsUrl, {
      headers: {
        cookie: `authToken=${authToken}`,
      },
    });

    await new Promise<void>((resolve, reject) => {
      ws.on('open', () => {
        resolve();
      });

      ws.on('error', (error) => {
        reject(error);
      });

      setTimeout(() => reject(new Error('Connection timeout')), 5000);
    });

    const message = await new Promise<any>((resolve) => {
      ws.on('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    expect(message.type).toBe('room_joined');
    expect(message.payload.roomId).toBe(roomId);

    ws.close();
  });

  /**
   * Test: Envoyer un coup et recevoir game_update
   *
   * 🔴 DÉPENDANCE YASSINE: Nécessite que TicTacToe2Players soit implémenté
   */
  it('should send a move and receive game update', async () => {
    // Créer 2 joueurs pour remplir la salle
    const wsUrl = `ws://localhost:${app.server.address().port}/ws/game/${roomId}`;

    const ws1 = new WebSocket(wsUrl, {
      headers: { cookie: `authToken=${authToken}` },
    });

    // Créer un 2ème joueur
    const registerRes2 = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        username: 'player2',
        email: 'player2@test.com',
        password: 'Password123!',
      },
    });

    const authToken2 = registerRes2.cookies.find(c => c.name === 'authToken')?.value ?? '';

    const ws2 = new WebSocket(wsUrl, {
      headers: { cookie: `authToken=${authToken2}` },
    });

    await new Promise(resolve => setTimeout(resolve, 1000));

    // Joueur 1 joue
    ws1.send(JSON.stringify({
      type: 'move',
      payload: { row: 0, col: 0 },
    }));

    const updateMessage = await new Promise<any>((resolve) => {
      ws2.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.type === 'game_update') {
          resolve(msg);
        }
      });
    });

    expect(updateMessage.type).toBe('game_update');
    expect(updateMessage.payload.state.board[0][0]).not.toBeNull();

    ws1.close();
    ws2.close();
  });

  /**
   * Test: Gestion de la déconnexion
   */
  it('should handle player disconnection', async () => {
    const wsUrl = `ws://localhost:${app.server.address().port}/ws/game/${roomId}`;
    const ws = new WebSocket(wsUrl, {
      headers: { cookie: `authToken=${authToken}` },
    });

    await new Promise(resolve => setTimeout(resolve, 500));

    ws.close();

    // Vérifier que la salle est nettoyée
    const roomsRes = await app.inject({
      method: 'GET',
      url: '/api/game/rooms',
      cookies: { authToken },
    });

    const roomsData = JSON.parse(roomsRes.payload);
    const room = roomsData.data.rooms.find((r: any) => r.roomId === roomId);

    // La salle doit soit être supprimée, soit avoir 0 joueurs
    expect(!room || room.players === 0).toBe(true);
  });
});
```

---

## 5. Messages WebSocket

### Récapitulatif des Messages

**Client → Serveur**:

| Type | Payload | Description |
|------|---------|-------------|
| `move` | `{ row: number, col: number }` | Jouer un coup |
| `leave` | - | Quitter la partie |
| `pong` | - | Réponse au ping (heartbeat) |

**Serveur → Client**:

| Type | Payload | Description | Trigger |
|------|---------|-------------|---------|
| `room_joined` | `{ roomId, playerIndex, state }` | Confirmation de connexion | Nouveau joueur connecté |
| `player_joined` | `{ userId, username }` | Un autre joueur a rejoint | Nouveau joueur connecté |
| `game_start` | `{ roomId, state }` | La partie démarre | Salle pleine |
| `game_update` | `{ roomId, state }` | Mise à jour après un coup | Coup valide joué |
| `game_end` | `{ roomId, state, reason? }` | Fin de partie | Victoire, match nul, abandon |
| `player_disconnected` | `{ userId, username, reconnectDeadline }` | Joueur déconnecté | Connexion perdue |
| `player_reconnected` | `{ userId, username }` | Joueur reconnecté | Reconnexion réussie |
| `player_left` | `{ userId, username, state }` | Joueur a quitté | Départ définitif |
| `reconnected` | `{ state }` | État complet après reconnexion | Reconnexion réussie |
| `ping` | `{ timestamp }` | Heartbeat | Toutes les 15s |
| `error` | `{ message }` | Erreur | Coup invalide, etc. |

---

## 6. Planning d'Implémentation

### Semaine 1: Fondations (P0)

**Jour 1-2**: GameRoom.ts
- [ ] Créer la classe `GameRoom`
- [ ] Implémenter `addPlayer()`, `removePlayer()`
- [ ] Implémenter `broadcast()`, `sendToPlayer()`
- [ ] Implémenter `handleMove()` avec placeholder

**Jour 3-4**: GameManager.ts
- [ ] Créer le singleton `GameManager`
- [ ] Implémenter `createRoom()`, `getRoom()`
- [ ] Implémenter `joinRoom()`, `leaveRoom()`
- [ ] Implémenter `getAvailableRooms()`

**Jour 5**: Route WebSocket
- [ ] Créer `/api/game/create` (REST)
- [ ] Créer `/api/game/rooms` (REST)
- [ ] Créer `/ws/game/:roomId` (WebSocket)
- [ ] Implémenter l'authentification JWT
- [ ] Gérer les messages `move` et `leave`

**🔴 Blocage avec YASSINE**:
- Nécessite `GameEngine`, `TicTacToe2Players`, `TicTacToe3Players` pour tester `startGame()` et `handleMove()`
- Synchronisation en milieu de semaine pour intégrer les classes

---

### Semaine 2: Robustesse (P1)

**Jour 1-2**: Gestion des déconnexions
- [ ] Ajouter `handlePlayerDisconnect()` dans `GameRoom`
- [ ] Ajouter `handlePlayerReconnect()` dans `GameRoom`
- [ ] Ajouter `handlePlayerAbandon()` dans `GameRoom`
- [ ] Implémenter les timers de 30 secondes
- [ ] Modifier `routes/game.ts` pour utiliser disconnect au lieu de leave

**Jour 3-4**: Shared types
- [ ] Créer `packages/shared-types/src/schemas/game.ts`
- [ ] Définir tous les schémas Zod
- [ ] Exporter dans `index.ts`
- [ ] Remplacer les validations inline par les schémas partagés

**Jour 5**: Tests manuels
- [ ] Tester connexion/déconnexion
- [ ] Tester reconnexion avant timeout
- [ ] Tester abandon après timeout
- [ ] Vérifier synchronisation état entre clients

**🔴 Blocage avec BD (Frontend)**:
- Nécessite `useGame.ts` hook pour tester la communication bout-en-bout
- Synchronisation en milieu de semaine

---

### Semaine 3: Optimisations (P2)

**Jour 1-2**: Heartbeat
- [ ] Ajouter `startHeartbeat()`, `stopHeartbeat()` dans `GameRoom`
- [ ] Ajouter `handlePong()` dans `GameRoom`
- [ ] Modifier `routes/game.ts` pour gérer `pong`
- [ ] Ajouter schémas `ping`/`pong` dans shared-types
- [ ] Tester détection connexions mortes

**Jour 3-4**: Tests d'intégration
- [ ] Créer `apps/backend/tests/routes/game.test.ts`
- [ ] Implémenter test de connexion
- [ ] Implémenter test d'envoi de coup
- [ ] Implémenter test de déconnexion
- [ ] Implémenter test de broadcast

**Jour 5**: Documentation et nettoyage
- [ ] Documenter tous les événements WebSocket
- [ ] Ajouter logs structurés
- [ ] Optimiser le nettoyage des salles vides
- [ ] Code review et refactoring

---

## Livrables Finaux

- ✅ `apps/backend/src/services/game/GameRoom.ts`
- ✅ `apps/backend/src/services/game/GameManager.ts`
- ✅ `apps/backend/src/routes/game.ts`
- ✅ `packages/shared-types/src/schemas/game.ts`
- ✅ `apps/backend/tests/routes/game.test.ts`

---

## Points de Synchronisation

### Avec YASSINE (Backend & Logique de Jeu)

**Mercredi Semaine 1**:
- Récupérer `GameEngine.ts`, `TicTacToe2Players.ts`, `TicTacToe3Players.ts`
- Vérifier l'interface `GameState` et les méthodes
- Intégrer dans `GameRoom.startGame()` et `GameRoom.handleMove()`

**Vendredi Semaine 2**:
- Tester l'intégration complète Backend ↔ WebSocket
- Valider la persistance des parties si implémentée

---

### Avec BD (Frontend & Canvas)

**Mercredi Semaine 2**:
- Fournir les schémas Zod finaux (`shared-types/schemas/game.ts`)
- Documenter tous les messages WebSocket
- Aider à l'intégration du hook `useGame.ts`

**Vendredi Semaine 3**:
- Tests end-to-end Frontend ↔ Backend
- Validation du flux complet: création salle → jeu → déconnexion

---

## Notes Techniques

### Patterns Réutilisés du Chat

Le code existant dans `routes/chat.ts` et `hooks/useChat.ts` fournit déjà:
- ✅ Authentification JWT via cookie
- ✅ Pattern de broadcast WebSocket
- ✅ Gestion des déconnexions
- ✅ Validation Zod des messages

**Adaptations nécessaires**:
- ❌ Chat = broadcast global → Jeu = broadcast par room
- ❌ Chat = messages libres → Jeu = état structuré + validation stricte
- ❌ Chat = pas de reconnexion → Jeu = reconnexion avec timeout

### Sécurité

- ✅ JWT obligatoire pour WebSocket
- ✅ Validation Zod de tous les messages entrants
- ✅ Vérification côté serveur de tous les coups (via `GameEngine.validateMove()`)
- ✅ Rate limiting possible via Fastify plugins

### Performance

- WebSocket = connexion persistante (pas de overhead HTTP)
- Broadcast optimisé (une seule sérialisation JSON par message)
- Nettoyage automatique des salles vides
- Heartbeat pour détecter les connexions mortes

---

**FIN DU GUIDE D'IMPLÉMENTATION - YAVIER**