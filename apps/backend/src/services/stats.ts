import type Database from 'better-sqlite3';

// Type definitions for stats data structures
export interface PlayerStats {
  userId: number;
  username: string;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  gamesDraw: number;
  winStreak: number;
  bestWinStreak: number;
  lastPlayedAtMs: number | null;
}

export interface MatchHistoryEntry {
  gameId: number;
  roomName: string;
  mode: '1v1' | '1v1v1';
  result: 'win' | 'loss' | 'draw';
  opponentUsername: string;
  playedAtMs: number;
}

// ============================================================================
// StatsService Class: Encapsulates all stats operations
// ============================================================================
export class StatsService {
  constructor(private db: Database.Database) {}

  // --------------------------------------------------------------------------
  // Get or Create Player Stats
  // --------------------------------------------------------------------------
  // Ensures every user has a PlayerStats entry (lazy initialization)
  // Called: When a user finishes their first game
  getOrCreatePlayerStats(userId: number): PlayerStats {
    const stmt = this.db.prepare(`
        SELECT
          ps.*,                    -- All columns from PlayerStats
          u.username              -- Join username for display
        FROM PlayerStats ps
        INNER JOIN Users u ON u.id = ps.userId
        WHERE ps.userId = ?       -- Filter by user ID
      `);

    let stats = stmt.get(userId) as PlayerStats | undefined;

    if (!stats) {
      const insertStmt = this.db.prepare(`
                INSERT INTO PlayerStats (
                    userId,
                    gamesPlayed, gamesWon, gamesLost, gamesDraw,
                    winStreak, bestWinStreak,
                    eloRating, peakEloRating,
                    level, experience
                ) VALUES (?, 0, 0, 0, 0, 0, 0, 1200, 1200, 1, 0)
      `);
      insertStmt.run(userId);
      stats = stmt.get(userId) as PlayerStats;
    }
    return stats!;
  }

  // --------------------------------------------------------------------------
  // Update Stats After Game Completion
  // --------------------------------------------------------------------------
  // Called: When a game finishes (from game service)
  // Updates win/loss/draw counters and last played timestamp
  updateStatsAfterGame(userId: number, result: 'win' | 'loss' | 'draw'): void {
    this.getOrCreatePlayerStats(userId);

    const updateStmt = this.db.prepare(`
            UPDATE PlayerStats
            SET
                gamesPlayed = gamesPlayed + 1,                    -- Increment games played
                gamesWon = gamesWon + ?,                          -- +1 if win, +0 otherwise
                gamesLost = gamesLost + ?,                        -- +1 if loss, +0 otherwise
                gamesDraw = gamesDraw + ?,                        -- +1 if draw, +0 otherwise
                lastPlayedAtMs = ?                                -- Current timestamp
            WHERE userId = ?
            `);

    updateStmt.run(
      result === 'win' ? 1 : 0, // gamesWon increment
      result === 'loss' ? 1 : 0, // gamesLost increment
      result === 'draw' ? 1 : 0, // gamesDraw increment
      Date.now(), // lastPlayedAtMs
      userId
    );
  }

  // --------------------------------------------------------------------------
  // Get Match History for a User
  // --------------------------------------------------------------------------
  // Returns: Last N matches for a specific user with results and opponents
  getMatchHistory(userId: number, limit: number = 20): MatchHistoryEntry[] {
    const stmt = this.db.prepare(`
      SELECT
        g.id as gameId,
        g.roomName,
        g.mode,
        g.endedAtMs as playedAtMs,
        -- Determine result: win, loss, or draw
        CASE
          WHEN g.winnerId = ? THEN 'win'
          WHEN g.winnerId IS NULL THEN 'draw'
          ELSE 'loss'
        END as result,
        -- Get opponent username (first found opponent in GamePlayers)
        (
          SELECT u.username
          FROM GamePlayers gp
          INNER JOIN Users u ON u.id = gp.userId
          WHERE gp.gameId = g.id AND gp.userId != ?
          LIMIT 1
        ) as opponentUsername,
      FROM Games g
      INNER JOIN GamePlayers gp ON gp.gameId = g.id
      WHERE gp.userId = ?                -- Filter games this user played
        AND g.status = 'finished'        -- Only completed games
      ORDER BY g.endedAtMs DESC          -- Most recent first
      LIMIT ?
    `);

    return stmt.all(userId, userId, userId, limit) as MatchHistoryEntry[];
  }
}
