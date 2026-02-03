import { randomUUID } from 'crypto';

import type { WebSocket } from '@fastify/websocket';
import type { Database } from 'better-sqlite3';

import { GameRoom } from './GameRoom.js';
import type { GameMode } from './GameRoom.js';

/**
 * GameManager - Singleton qui gère toutes les salles de jeu
 *
 * Responsabilités:
 * - Créer de nouvelles salles avec ID unique
 * - Récupérer une salle existante
 * - Gérer l'ajout/suppression de joueurs dans les salles
 * - Nettoyer les salles vides
 * - Lister les salles disponibles pour le lobby
 * - Persister les données de jeu dans la base de données
 */
export class GameManager {
  private static instance: GameManager;

  // Map de toutes les salles actives (roomId -> GameRoom)
  private rooms: Map<string, GameRoom> = new Map();

  // Référence à la base de données
  private db: Database | null = null;

  /**
   * Constructeur privé (pattern Singleton)
   */
  private constructor() {}

  /**
   * Initialise la référence à la base de données
   * @param db - Instance better-sqlite3
   */
  setDatabase(db: Database): void {
    this.db = db;
  }

  /**
   * Récupère la référence à la base de données
   * @returns L'instance de la base de données ou null
   */
  getDatabase(): Database | null {
    return this.db;
  }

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
   * Récupère une salle existante par son nom
   * @param roomName - Nom de la salle
   * @returns La GameRoom ou undefined si non trouvée
   */
  getRoomByName(roomName: string): GameRoom | undefined {
    for (const room of this.rooms.values()) {
      if (room.getRoomName() === roomName) {
        return room;
      }
    }
    return undefined;
  }

  /**
   * Vérifie si un joueur était dans une partie via le roomName (pour reconnexion)
   * @param roomName - Nom de la salle
   * @param userId - ID du joueur
   * @returns Le roomId si le joueur peut se reconnecter, null sinon
   */
  canPlayerReconnect(roomName: string, userId: number): string | null {
    if (!this.db) return null;

    // Chercher les parties actives par roomName (la plus récente d'abord)
    const gameRow = this.db
      .prepare(
        `SELECT g.id, g.roomId FROM Games g
         INNER JOIN GamePlayers gp ON gp.gameId = g.id
         WHERE g.roomName = ? AND g.status IN ('waiting', 'playing') AND gp.userId = ?
         ORDER BY g.createdAtMs DESC LIMIT 1`
      )
      .get(roomName, userId) as { id: number; roomId: string } | undefined;

    if (!gameRow) return null;

    // Vérifier que la room existe encore en mémoire
    if (!this.rooms.has(gameRow.roomId)) return null;

    return gameRow.roomId;
  }

  /**
   * Crée une nouvelle salle de jeu
   * @param mode - Mode de jeu ('1v1' ou '1v1v1')
   * @param creatorId - ID de l'utilisateur créateur
   * @param visibility - Visibilité de la salle ('public' ou 'private')
   * @param roomName - Nom de la salle
   * @returns La GameRoom nouvellement créée
   * @throws Error si le nom est déjà pris (pour rooms publiques uniquement)
   */
  createRoom(
    mode: GameMode,
    creatorId: number,
    visibility: 'public' | 'private',
    roomName: string
  ): GameRoom {
    // Pour les rooms PUBLIQUES: vérifier que le nom n'est pas déjà pris
    if (visibility === 'public') {
      // Vérifier en mémoire
      const existingRoom = this.getRoomByName(roomName);
      if (existingRoom && existingRoom.getVisibility() === 'public') {
        throw new Error('Room name already taken');
      }

      // Vérifier en base de données (room en attente ou en cours)
      if (this.db) {
        const existingGame = this.db
          .prepare(
            `SELECT id FROM Games
             WHERE roomName = ? AND visibility = 'public' AND status IN ('waiting', 'playing')
             LIMIT 1`
          )
          .get(roomName) as { id: number } | undefined;

        if (existingGame) {
          throw new Error('Room name already taken');
        }
      }
    }

    // Pour les rooms PRIVÉES: pas de vérification de nom (roomId unique suffit)

    // Créer une nouvelle partie
    const roomId = randomUUID().slice(0, 8).toUpperCase();
    const createdAtMs = Date.now();

    // Insérer dans la table Games avec gestion de la race condition
    if (this.db) {
      try {
        this.db
          .prepare(
            `INSERT INTO Games (roomId, roomName, mode, visibility, status, createdAtMs)
             VALUES (?, ?, ?, ?, 'waiting', ?)`
          )
          .run(roomId, roomName, mode, visibility, createdAtMs);
      } catch (error: unknown) {
        // Race condition: une autre requête a créé une room publique avec le même nom
        if (
          visibility === 'public' &&
          error &&
          typeof error === 'object' &&
          'code' in error &&
          error.code === 'SQLITE_CONSTRAINT'
        ) {
          // Un thread concurrent a créé la room entre la vérification et l'INSERT
          throw new Error('Room name already taken');
        }
        // Pour rooms privées ou autre erreur, propager
        throw error;
      }
    }

    // Créer la salle avec callback de nettoyage
    const room = new GameRoom(roomId, mode, creatorId, visibility, roomName, this.db, () =>
      this.deleteRoom(roomId)
    );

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
        // Marquer la game comme abandonnée en BDD pour libérer le nom
        if (this.db) {
          try {
            this.db
              .prepare('UPDATE Games SET status = ? WHERE roomId = ?')
              .run('abandoned', roomId);
          } catch (error) {
            // Log error but continue cleanup
            console.error('Failed to mark game as abandoned:', error);
          }
        }
        // Supprimer de la mémoire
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
  getAvailableRooms(mode?: GameMode): {
    roomId: string;
    mode: GameMode;
    players: number;
    maxPlayers: number;
    visibility: 'public' | 'private';
    roomName: string;
  }[] {
    const available: {
      roomId: string;
      mode: GameMode;
      players: number;
      maxPlayers: number;
      visibility: 'public' | 'private';
      roomName: string;
    }[] = [];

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
            visibility: room.getVisibility(),
            roomName: room.getRoomName(),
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

  /**
   * Graceful shutdown: closes all WebSocket connections and marks games as abandoned
   * Called when the server is shutting down
   */
  shutdown(): void {
    // Close all WebSocket connections in all rooms
    for (const [, room] of this.rooms) {
      room.closeAllConnections();
    }

    // Mark all active games as abandoned in database
    if (this.db) {
      try {
        this.db
          .prepare("UPDATE Games SET status = 'abandoned' WHERE status IN ('waiting', 'playing')")
          .run();
      } catch (error) {
        console.error('Failed to mark games as abandoned during shutdown:', error);
      }
    }

    // Clear all rooms from memory
    this.rooms.clear();
  }
}
