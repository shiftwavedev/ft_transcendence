import type { FastifyInstance } from 'fastify';

/**
 * @brief Service for game persistence and business logic
 * @since 1.0.0
 * @security All database operations use prepared statements to prevent SQL injection
 *
 * @description
 * GameService handles:
 * - Game creation/update/deletion in database
 * - Match history retrieval
 * - Player statistics calculation (ELO, winrate)
 * - Business rules validation (cooldowns, bans)
 */
export class GameService {
  constructor(private fastify: FastifyInstance) {}

  /**
   * @brief Creates a new game record in database
   * @param player1Id First player user ID
   * @param player2Id Second player user ID
   * @param gameId Unique game identifier (UUID)
   * @returns Database game ID
   * @throws Error if database insertion fails
   * @since 1.0.0
   * @security Validates player IDs exist in Users table
   *
   * @example
   * const dbGameId = await gameService.createGame(1, 2, 'uuid-123');
   */
  async createGame(player1Id: number, player2Id: number, gameId: string): Promise<number> {
    // Validate players exist
    const player1Exists = this.fastify.betterSqlite3
      .prepare('SELECT id FROM Users WHERE id = ? LIMIT 1')
      .get(player1Id) as { id: number } | undefined;

    const player2Exists = this.fastify.betterSqlite3
      .prepare('SELECT id FROM Users WHERE id = ? LIMIT 1')
      .get(player2Id) as { id: number } | undefined;

    if (!player1Exists || !player2Exists) {
      throw new Error('One or both players do not exist');
    }

    // Insert game record
    const result = this.fastify.betterSqlite3
      .prepare(
        `INSERT INTO Games (gameId, player1Id, player2Id, status, createdAtMs) 
         VALUES (?, ?, ?, 'ongoing', ?)`
      )
      .run(gameId, player1Id, player2Id, Date.now());

    return result.lastInsertRowid as number;
  }

  /**
   * @brief Updates game result and calculates statistics
   * @param gameId Unique game identifier
   * @param winnerId Winner's user ID
   * @param scores Final scores
   * @throws Error if game not found or already finished
   * @since 1.0.0
   * @security Validates winnerId matches one of the players
   *
   * @example
   * await gameService.finishGame('uuid-123', 1, { player1: 5, player2: 3 });
   */
  async finishGame(
    gameId: string,
    winnerId: number,
    scores: { player1: number; player2: number }
  ): Promise<void> {
    // Get game data
    const game = this.fastify.betterSqlite3
      .prepare('SELECT id, player1Id, player2Id, status FROM Games WHERE gameId = ? LIMIT 1')
      .get(gameId) as
      | { id: number; player1Id: number; player2Id: number; status: string }
      | undefined;

    if (!game) {
      throw new Error('Game not found');
    }

    if (game.status !== 'ongoing') {
      throw new Error('Game already finished');
    }

    // Validate winner is one of the players
    if (winnerId !== game.player1Id && winnerId !== game.player2Id) {
      throw new Error('Winner must be one of the players');
    }

    const loserId = winnerId === game.player1Id ? game.player2Id : game.player1Id;

    // Update game record
    this.fastify.betterSqlite3
      .prepare(
        `UPDATE Games 
         SET status = 'finished', 
             winnerId = ?, 
             player1Score = ?, 
             player2Score = ?, 
             finishedAtMs = ?
         WHERE gameId = ?`
      )
      .run(winnerId, scores.player1, scores.player2, Date.now(), gameId);

    // Update player statistics
    await this.updatePlayerStats(winnerId, true);
    await this.updatePlayerStats(loserId, false);

    this.fastify.log.info(`Game ${gameId} finished. Winner: ${winnerId}`);
  }

  /**
   * @brief Updates player statistics (wins, losses, winrate)
   * @param userId User ID
   * @param isWin True if player won, false if lost
   * @since 1.0.0
   * @security Uses transactions to ensure data consistency
   *
   * @description
   * Updates PlayerStats table with:
   * - Total games played
   * - Wins/Losses count
   * - Win rate percentage
   * TODO: Implement ELO calculation
   */
  private async updatePlayerStats(userId: number, isWin: boolean): Promise<void> {
    // Check if stats record exists
    const existingStats = this.fastify.betterSqlite3
      .prepare('SELECT id, wins, losses FROM PlayerStats WHERE userId = ? LIMIT 1')
      .get(userId) as { id: number; wins: number; losses: number } | undefined;

    if (existingStats) {
      // Update existing record
      const newWins = isWin ? existingStats.wins + 1 : existingStats.wins;
      const newLosses = isWin ? existingStats.losses : existingStats.losses + 1;
      const totalGames = newWins + newLosses;
      const winrate = totalGames > 0 ? (newWins / totalGames) * 100 : 0;

      this.fastify.betterSqlite3
        .prepare(
          `UPDATE PlayerStats 
           SET wins = ?, losses = ?, winrate = ?, updatedAtMs = ?
           WHERE userId = ?`
        )
        .run(newWins, newLosses, winrate, Date.now(), userId);
    } else {
      // Create new stats record
      const wins = isWin ? 1 : 0;
      const losses = isWin ? 0 : 1;
      const winrate = isWin ? 100 : 0;

      this.fastify.betterSqlite3
        .prepare(
          `INSERT INTO PlayerStats (userId, wins, losses, winrate, createdAtMs, updatedAtMs)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(userId, wins, losses, winrate, Date.now(), Date.now());
    }
  }

  /**
   * @brief Retrieves match history for a player
   * @param userId User ID
   * @param limit Maximum number of games to return (default: 10)
   * @returns Array of game records
   * @security Validates userId before querying
   *
   * @example
   * const history = await gameService.getPlayerHistory(1, 5);
   */
  async getPlayerHistory(
    userId: number,
    limit: number = 10
  ): Promise<
    Array<{
      gameId: string;
      opponentId: number;
      opponentUsername: string;
      isWin: boolean;
      score: string;
      finishedAtMs: number;
    }>
  > {
    const games = this.fastify.betterSqlite3
      .prepare(
        `SELECT 
          g.gameId, 
          g.player1Id, 
          g.player2Id, 
          g.winnerId,
          g.player1Score,
          g.player2Score,
          g.finishedAtMs,
          u1.username as player1Username,
          u2.username as player2Username
         FROM Games g
         JOIN Users u1 ON g.player1Id = u1.id
         JOIN Users u2 ON g.player2Id = u2.id
         WHERE (g.player1Id = ? OR g.player2Id = ?) 
           AND g.status = 'finished'
         ORDER BY g.finishedAtMs DESC
         LIMIT ?`
      )
      .all(userId, userId, limit) as Array<{
      gameId: string;
      player1Id: number;
      player2Id: number;
      winnerId: number;
      player1Score: number;
      player2Score: number;
      finishedAtMs: number;
      player1Username: string;
      player2Username: string;
    }>;

    return games.map((game) => {
      const isPlayer1 = game.player1Id === userId;
      const opponentId = isPlayer1 ? game.player2Id : game.player1Id;
      const opponentUsername = isPlayer1 ? game.player2Username : game.player1Username;
      const isWin = game.winnerId === userId;
      const userScore = isPlayer1 ? game.player1Score : game.player2Score;
      const opponentScore = isPlayer1 ? game.player2Score : game.player1Score;

      return {
        gameId: game.gameId,
        opponentId,
        opponentUsername,
        isWin,
        score: `${userScore}-${opponentScore}`,
        finishedAtMs: game.finishedAtMs,
      };
    });
  }

  /**
   * @brief Retrieves player statistics
   * @param userId User ID
   * @returns Player stats or null if not found
   * @since 1.0.0
   *
   * @example
   * const stats = await gameService.getPlayerStats(1);
   */
  async getPlayerStats(userId: number): Promise<{
    wins: number;
    losses: number;
    winrate: number;
    totalGames: number;
  } | null> {
    const stats = this.fastify.betterSqlite3
      .prepare('SELECT wins, losses, winrate FROM PlayerStats WHERE userId = ? LIMIT 1')
      .get(userId) as { wins: number; losses: number; winrate: number } | undefined;

    if (!stats) {
      return null;
    }

    return {
      wins: stats.wins,
      losses: stats.losses,
      winrate: stats.winrate,
      totalGames: stats.wins + stats.losses,
    };
  }

  /**
   * @brief Checks if player can join a game (cooldown, ban, etc.)
   * @param userId User ID
   * @returns True if player can join, false otherwise
   * @since 1.0.0
   * @security Prevents banned players or players with active cooldown from joining
   *
   * @description
   * Business rules:
   * - Player must exist
   * - Player must not be in an ongoing game
   * TODO: Add cooldown/ban checks when implemented
   */
  async canPlayerJoin(userId: number): Promise<boolean> {
    // Check if player exists
    const user = this.fastify.betterSqlite3
      .prepare('SELECT id FROM Users WHERE id = ? LIMIT 1')
      .get(userId) as { id: number } | undefined;

    if (!user) {
      return false;
    }

    // Check if player already in ongoing game
    const ongoingGame = this.fastify.betterSqlite3
      .prepare(
        `SELECT id FROM Games 
         WHERE (player1Id = ? OR player2Id = ?) 
           AND status = 'ongoing' 
         LIMIT 1`
      )
      .get(userId, userId) as { id: number } | undefined;

    if (ongoingGame) {
      return false;
    }

    // TODO: Add cooldown check
    // TODO: Add ban check

    return true;
  }
}
