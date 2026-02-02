import type { WebSocket } from '@fastify/websocket';
import type { GameState } from '@ft-transcendence/shared-types';
import type { Database } from 'better-sqlite3';

export type GameMode = '1v1' | '1v1v1';
import type { GameEngine } from './GameEngine.js';
import { StatsService } from './stats.js';
import { TicTacToe2Players } from './TicTacToe2Players.js';
import { TicTacToe3Players } from './TicTacToe3Players.js';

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
  private onGameEnd: (() => void) | null = null; // Callback appelé quand la partie se termine

  /**
   * Constructeur - Initialise une nouvelle salle de jeu
   * @param roomId - Identifiant unique de la salle
   * @param mode - Mode de jeu ('1v1' ou '1v1v1')
   * @param creatorId - ID de l'utilisateur qui a créé la salle
   * @param visibility - Visibilité de la salle
   * @param roomName - Nom de la salle
   * @param db - Référence à la base de données
   * @param onGameEnd - Callback appelé quand la partie se termine
   */
  constructor(
    roomId: string,
    mode: GameMode,
    creatorId: number,
    visibility: 'public' | 'private',
    roomName: string,
    db: Database | null = null,
    onGameEnd: (() => void) | null = null
  ) {
    this.roomId = roomId;
    this.mode = mode;
    this.maxPlayers = mode === '1v1' ? 2 : 3;
    this.creatorId = creatorId;
    this.visibility = visibility;
    this.roomName = roomName;
    this.db = db;
    this.onGameEnd = onGameEnd;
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
   * Récupère les infos d'un joueur depuis la BD (pour vérifier s'il était dans la partie)
   * @param userId - ID du joueur
   * @returns Les infos du joueur ou null s'il n'était pas dans la partie
   */
  private getPlayerFromDb(userId: number): { symbol: string } | null {
    if (!this.db) return null;

    const gameRow = this.db.prepare('SELECT id FROM Games WHERE roomId = ?').get(this.roomId) as
      | { id: number }
      | undefined;

    if (!gameRow) return null;

    const playerRow = this.db
      .prepare('SELECT symbol FROM GamePlayers WHERE gameId = ? AND userId = ?')
      .get(gameRow.id, userId) as { symbol: string } | undefined;

    return playerRow ?? null;
  }

  /**
   * Ajoute un joueur à la salle (ou le reconnecte s'il était déjà dans la partie)
   * @param socket - WebSocket du joueur
   * @param userId - ID du joueur
   * @param username - Nom du joueur
   * @returns true si ajouté/reconnecté avec succès, false sinon
   */
  addPlayer(socket: WebSocket, userId: number, username: string): boolean {
    // 1. Vérifier si le joueur est déjà connecté (doublon de connexion)
    if (this.players.has(userId)) return false;

    // 2. Vérifier si c'est une reconnexion (joueur était dans GamePlayers)
    const existingPlayer = this.getPlayerFromDb(userId);
    if (existingPlayer) {
      // Reconnexion: ajouter le joueur à la Map en mémoire
      this.players.set(userId, { socket, userId, username });

      // Si le jeu est en cours, marquer le joueur comme connecté
      if (this.engine) {
        const state = this.engine.getState();
        const player = state.players.find((p) => p.userId === userId);
        if (player) {
          player.connected = true;
        }
      } else {
        // Le jeu n'a pas encore démarré, vérifier si on peut le démarrer
        if (this.players.size === this.maxPlayers) {
          this.startGame();
        }
      }
      return true;
    }

    // 3. Nouveau joueur: vérifier si la salle est pleine
    if (this.players.size >= this.maxPlayers) return false;

    // Ajouter le joueur à la Map en mémoire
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

        // Mettre à jour les statistiques et nettoyer la partie
        // if (this.db) {
        //   const winnerId = newState.winner;
        //   const now = Date.now();

        //   // Récupérer l'ID de la partie
        //   const gameRow = this.db
        //     .prepare('SELECT id FROM Games WHERE roomId = ?')
        //     .get(this.roomId) as { id: number } | undefined;

        //   if (gameRow) {
        //     // Mettre à jour PlayerStats pour chaque joueur
        //     const gamePlayers = this.db
        //       .prepare('SELECT userId FROM GamePlayers WHERE gameId = ?')
        //       .all(gameRow.id) as { userId: number }[];

        //     for (const { userId: playerId } of gamePlayers) {
        //       // Vérifier si le joueur a déjà des stats
        //       const existingStats = this.db
        //         .prepare('SELECT id FROM PlayerStats WHERE userId = ?')
        //         .get(playerId) as { id: number } | undefined;

        //       if (!existingStats) {
        //         // Créer une entrée PlayerStats
        //         this.db
        //           .prepare(
        //             `INSERT INTO PlayerStats (userId, gamesPlayed, gamesWon, gamesLost, gamesDraw, winStreak, bestWinStreak, lastPlayedAtMs)
        //              VALUES (?, 0, 0, 0, 0, 0, 0, ?)`
        //           )
        //           .run(playerId, now);
        //       }

        //       // Déterminer le résultat pour ce joueur
        //       if (winnerId === null) {
        //         // Match nul
        //         this.db
        //           .prepare(
        //             `UPDATE PlayerStats SET
        //                gamesPlayed = gamesPlayed + 1,
        //                gamesDraw = gamesDraw + 1,
        //                winStreak = 0,
        //                lastPlayedAtMs = ?
        //              WHERE userId = ?`
        //           )
        //           .run(now, playerId);
        //       } else if (winnerId === playerId) {
        //         // Victoire
        //         this.db
        //           .prepare(
        //             `UPDATE PlayerStats SET
        //                gamesPlayed = gamesPlayed + 1,
        //                gamesWon = gamesWon + 1,
        //                winStreak = winStreak + 1,
        //                bestWinStreak = MAX(bestWinStreak, winStreak + 1),
        //                lastPlayedAtMs = ?
        //              WHERE userId = ?`
        //           )
        //           .run(now, playerId);
        //       } else {
        //         // Défaite
        //         this.db
        //           .prepare(
        //             `UPDATE PlayerStats SET
        //                gamesPlayed = gamesPlayed + 1,
        //                gamesLost = gamesLost + 1,
        //                winStreak = 0,
        //                lastPlayedAtMs = ?
        //              WHERE userId = ?`
        //           )
        //           .run(now, playerId);
        //       }
        //     }

        //     // Supprimer la partie (GamePlayers et GameMoves seront supprimés par CASCADE)
        //     this.db.prepare('DELETE FROM Games WHERE id = ?').run(gameRow.id);
        //   }
        // }
        if (this.db) {
          const winnerId = newState.winner;
          const now = Date.now();

          // Get the game ID from the database
          const gameRow = this.db
            .prepare('SELECT id FROM Games WHERE roomId = ?')
            .get(this.roomId) as { id: number } | undefined;

          if (gameRow) {
            // ✅ CHANGE 1: Mark game as 'finished' instead of deleting it
            // This allows the match history to display completed games
            this.db
              .prepare(
                `UPDATE Games
                SET status = 'finished',
                    winnerId = ?,
                    endedAtMs = ?,
                    boardState = ?
                WHERE id = ?`
              )
              .run(
                winnerId, // Save the winner (or NULL for draw)
                now, // Timestamp when game ended
                JSON.stringify(newState.board), // Final board state
                gameRow.id
              );

            // ✅ CHANGE 2: Use StatsService instead of direct SQL queries
            // This centralizes stats logic and ensures consistency
            const statsService = new StatsService(this.db);

            // Get all players who participated in this game
            const gamePlayers = this.db
              .prepare('SELECT userId FROM GamePlayers WHERE gameId = ?')
              .all(gameRow.id) as { userId: number }[];

            // Update stats for each player
            for (const { userId: playerId } of gamePlayers) {
              // Determine the result for this player
              let result: 'win' | 'loss' | 'draw';

              if (winnerId === null) {
                // Game ended in a draw
                result = 'draw';
              } else if (winnerId === playerId) {
                // This player won
                result = 'win';
              } else {
                // This player lost
                result = 'loss';
              }

              // ✅ Use StatsService to update player statistics
              // This method handles:
              // - Creating PlayerStats entry if it doesn't exist
              // - Incrementing gamesPlayed, gamesWon/Lost/Draw
              // - Updating win streaks
              // - Setting lastPlayedAtMs timestamp
              statsService.updateStatsAfterGame(playerId, result);
            }
          }
        }
        // Appeler le callback de fin de partie pour nettoyer la room en mémoire
        if (this.onGameEnd) {
          this.onGameEnd();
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
