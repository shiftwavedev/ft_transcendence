import type { WebSocket } from '@fastify/websocket';
import type { GameState } from '@ft-transcendence/shared-types';
import type { Database } from 'better-sqlite3';

import type { GameEngine } from './GameEngine.js';
import { TicTacToe2Players } from './TicTacToe2Players.js';
import { TicTacToe3Players } from './TicTacToe3Players.js';
export type GameMode = '1v1' | '1v1v1';

/**
 * Représente un joueur connecté à une salle
 */
interface ConnectedPlayer {
  socket: WebSocket; // Connexion WebSocket du joueur
  userId: number; // ID unique du joueur
  username: string; // Nom d'affichage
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

  // Instance du moteur de jeu (TicTacToe2Players ou TicTacToe3Players)
  private engine: GameEngine | null = null;

  private players: Map<number, ConnectedPlayer> = new Map();
  private creatorId: number;
  private visibility: 'public' | 'private';
  private roomName: string;
  private db: Database | null = null;
  private moveNumber: number = 0; // Compteur de coups pour GameMoves

  /**
   * Constructeur - Initialise une nouvelle salle de jeu
   * @param roomId - Identifiant unique de la salle
   * @param mode - Mode de jeu ('1v1' ou '1v1v1')
   * @param creatorId - ID de l'utilisateur qui a créé la salle
   * @param visibility - Visibilité de la salle
   * @param roomName - Nom de la salle
   * @param db - Référence à la base de données
   */
  constructor(
    roomId: string,
    mode: GameMode,
    creatorId: number,
    visibility: 'public' | 'private',
    roomName: string,
    db: Database | null = null
  ) {
    this.roomId = roomId;
    this.mode = mode;
    this.maxPlayers = mode === '1v1' ? 2 : 3;
    this.creatorId = creatorId;
    this.visibility = visibility;
    this.roomName = roomName;
    this.db = db;
  }

  getCreatorId(): number {
    return this.creatorId;
  }

  getVisibility(): 'public' | 'private' {
    return this.visibility;
  }

  getRoomName(): string {
    return this.roomName;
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

    // Insérer dans GamePlayers
    if (this.db) {
      const symbols = ['X', 'O', 'Y'];
      const symbol = symbols[this.players.size - 1];
      const gameRow = this.db.prepare('SELECT id FROM Games WHERE roomId = ?').get(this.roomId) as
        | { id: number }
        | undefined;

      if (gameRow) {
        this.db
          .prepare(
            `INSERT INTO GamePlayers (gameId, userId, symbol, joinedAtMs)
             VALUES (?, ?, ?, ?)`
          )
          .run(gameRow.id, userId, symbol, Date.now());
      }
    }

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
    // 🔴 DÉPENDANCE BD: Utilise GameEngine.getState()
    if (this.engine) {
      const state = this.engine.getState();
      const player = state.players.find((p) => p.userId === userId);
      if (player) {
        player.connected = false;
      }
    }
  }

  /**
   * Démarre la partie une fois que tous les joueurs sont présents
   */
  private startGame(): void {
    const playerList = Array.from(this.players.values());

    // Créer l'instance du moteur de jeu selon le mode
    if (this.mode === '1v1') {
      this.engine = new TicTacToe2Players(
        playerList[0]!.userId,
        playerList[0]!.username,
        playerList[1]!.userId,
        playerList[1]!.username
      );
    } else {
      this.engine = new TicTacToe3Players(
        playerList[0]!.userId,
        playerList[0]!.username,
        playerList[1]!.userId,
        playerList[1]!.username,
        playerList[2]!.userId,
        playerList[2]!.username
      );
    }

    // Mettre à jour le status de la partie dans la BD
    if (this.db) {
      this.db
        .prepare(
          `UPDATE Games SET status = 'playing', startedAtMs = ?
           WHERE roomId = ?`
        )
        .run(Date.now(), this.roomId);
    }

    // Diffuser l'événement de début de partie
    this.broadcastState('game_start');
  }

  /**
   * Traite un coup d'un joueur
   * @param userId - ID du joueur qui joue
   * @param row - Ligne du coup (0-indexed)
   * @param col - Colonne du coup (0-indexed)
   */
  handleMove(userId: number, row: number, col: number): void {
    if (!this.engine) return;

    try {
      const newState = this.engine.makeMove(userId, row, col);

      // Insérer le coup dans GameMoves
      if (this.db) {
        this.moveNumber++;
        const gameRow = this.db
          .prepare('SELECT id FROM Games WHERE roomId = ?')
          .get(this.roomId) as { id: number } | undefined;

        if (gameRow) {
          this.db
            .prepare(
              `INSERT INTO GameMoves (gameId, playerId, moveNumber, row, col, timestamp)
               VALUES (?, ?, ?, ?, ?, ?)`
            )
            .run(gameRow.id, userId, this.moveNumber, row, col, Date.now());
        }
      }

      // Diffuser le nouvel état à tous les joueurs
      this.broadcastState('game_update', newState);

      // Vérifier si la partie est terminée
      if (this.engine.isGameOver()) {
        this.broadcastState('game_end', newState);

        // Mettre à jour la table Games avec le résultat final
        if (this.db) {
          const winnerId = newState.winner;
          const boardState = JSON.stringify(newState.board);
          this.db
            .prepare(
              `UPDATE Games SET status = 'finished', winnerId = ?, boardState = ?, endedAtMs = ?
               WHERE roomId = ?`
            )
            .run(winnerId, boardState, Date.now(), this.roomId);
        }
      } else if (newState.winner !== null || this.engine.isBoardFull()) {
        // MANCHE TERMINÉE MAIS PAS MATCH : Délai avant prochaine manche
        setTimeout(() => {
          if (this.engine && !this.engine.isGameOver()) {
            this.engine.startNextRound();
            this.broadcastState('game_update', this.engine.getState());
          }
        }, 3000);
      }
    } catch (error) {
      // Coup invalide - notifier uniquement le joueur concerné
      const player = this.players.get(userId);
      if (player) {
        this.sendToPlayer(player.socket, {
          type: 'error',
          payload: { message: 'Invalid move: ' + error },
        });
      }
    }
  }

  /**
   * Récupère l'état actuel du jeu
   * @returns L'état du jeu ou null si pas encore démarré
   *
   * 🔴 DÉPENDANCE BD: GameEngine.getState()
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
  private broadcastState(eventType: string, state?: GameState): void {
    const message = {
      type: eventType,
      payload: {
        roomId: this.roomId,
        state: state ?? this.engine?.getState(),
      },
    };

    const data = JSON.stringify(message);
    for (const [, player] of this.players) {
      if (player.socket.readyState === 1) {
        // 1 = OPEN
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
