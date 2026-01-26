import { randomUUID } from 'crypto';

import type { WebSocket } from '@fastify/websocket';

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
   * @param visibility - Visibilité de la salle ('public' ou 'private')
   * @param roomName - Nom de la salle
   * @returns La nouvelle GameRoom créée
   */
  createRoom(
    mode: GameMode,
    creatorId: number,
    visibility: 'public' | 'private',
    roomName: string
  ): GameRoom {
    // Générer un ID unique court (ex: "A3F8B2C1")
    const roomId = randomUUID().slice(0, 8).toUpperCase();

    // Créer la salle
    const room = new GameRoom(roomId, mode, creatorId, visibility, roomName);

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
  getAvailableRooms(
    mode?: GameMode
  ): {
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
}
