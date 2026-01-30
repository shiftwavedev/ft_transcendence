import type Database from 'better-sqlite3';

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
  eloRating: number;
  peakEloRating: number;
  level: number;
  experience: number;
}

export interface MatchHistoryEntry {
  gameId: number;
  roomName: string;
  mode: '1v1' | '1v1v1';
  result: 'win' | 'loss' | 'draw';
  opponentUsername: string;
  playedAtMs: number;
  eloDelta: number;
}

export class StatsService {
  constructor(private db: Database.Database) {}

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
  // Calculates ELO delta and updates all statistics
  updateStatsAfterGame(
    userId: number,
    result: 'win' | 'loss' | 'draw',
    componentID: number
    //gameId: number
  ): void {
    const playerStats = this.getOrCreatePlayerStats(userId);
    const opponentStats = this.getOrCreatePlayerStats(componentID);
    const k = 32; // K-factor for ELO calculation

    const expectedScore =
      1 / (1 + Math.pow(10, (opponentStats.eloRating - playerStats.eloRating) / 400));
    const actualScore = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;

    const eloDelta = Math.round(k * (actualScore - expectedScore));
    const newElo = playerStats.eloRating + eloDelta;

    let newWinStreak = playerStats.winStreak;
    let newBestStreak = playerStats.bestWinStreak;

    if (result === 'win') {
      newWinStreak += 1;
      newBestStreak = Math.max(newBestStreak, newWinStreak);
    } else if (result === 'loss') {
      newWinStreak = 0;
    }

    const xpGain = result === 'win' ? 100 : result === 'draw' ? 25 : 10;
    const newExperience = playerStats.experience + xpGain;

    const newLevel = Math.floor(newExperience / 500) + 1;

    const updateStmt = this.db.prepare(`
            UPDATE PlayerStats
            SET
                gamesPlayed = gamesPlayed + 1,                    -- Increment games played
                gamesWon = gamesWon + ?,                          -- +1 if win, +0 otherwise
                gamesLost = gamesLost + ?,                        -- +1 if loss, +0 otherwise
                gamesDraw = gamesDraw + ?,                        -- +1 if draw, +0 otherwise
                winStreak = ?,                                    -- New streak value
                bestWinStreak = ?,                                -- New best streak
                eloRating = ?,                                    -- New ELO rating
                peakEloRating = MAX(peakEloRating, ?),            -- Track peak ELO
                level = ?,                                        -- New level
                experience = ?,                                   -- New XP
                lastPlayedAtMs = ?                                -- Current timestamp
            WHERE userId = ?
            `);

    updateStmt.run(
      result === 'win' ? 1 : 0, // gamesWon increment
      result === 'loss' ? 1 : 0, // gamesLost increment
      result === 'draw' ? 1 : 0, // gamesDraw increment
      newWinStreak,
      newBestStreak,
      newElo,
      newElo, // For peakEloRating comparison
      newLevel,
      newExperience,
      Date.now(), // lastPlayedAtMs
      userId
    );
  }

  // --------------------------------------------------------------------------
  // Get Leaderboard (Top N Players by ELO)
  // --------------------------------------------------------------------------
  // Returns: Array of top players sorted by ELO rating
  getLeaderboard(limit: number = 10): PlayerStats[] {
    const stmt = this.db.prepare(`
        SELECT
            ps.*,                          -- All PlayerStats columns
            u.username                     -- Username from Users table
        FROM PlayerStats ps
        INNER JOIN Users u ON u.id = ps.userId
        WHERE ps.gamesPlayed > 0         -- Only show players who played
        ORDER BY ps.eloRating DESC       -- Sort by ELO (highest first)
        LIMIT ?                          -- Limit results (default 10)
        `);

    return stmt.all(limit) as PlayerStats[];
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
        -- ELO delta: Calculate based on result (simplified, could store in separate table)
        0 as eloDelta  -- TODO: Store actual ELO changes in GamePlayers table
      FROM Games g
      INNER JOIN GamePlayers gp ON gp.gameId = g.id
      WHERE gp.userId = ?                -- Filter games this user played
        AND g.status = 'finished'        -- Only completed games
      ORDER BY g.endedAtMs DESC          -- Most recent first
      LIMIT ?
    `);

    return stmt.all(userId, userId, userId, limit) as MatchHistoryEntry[];
  }

  // --------------------------------------------------------------------------
  // Get User Ranking Position
  // --------------------------------------------------------------------------
  // Returns: User's position in global leaderboard (e.g., #42 out of 1000)
  getUserRank(userId: number): { rank: number; totalPlayers: number } {
    // Count how many players have higher ELO
    const rankStmt = this.db.prepare(`
        SELECT COUNT(*) + 1 as rank
        FROM PlayerStats
        WHERE eloRating > (
        SELECT eloRating FROM PlayerStats WHERE userId = ?
        )
    `);

    // Count total players who have played at least one game
    const totalStmt = this.db.prepare(`
        SELECT COUNT(*) as total
        FROM PlayerStats
        WHERE gamesPlayed > 0
    `);

    const { rank } = rankStmt.get(userId) as { rank: number };
    const { total } = totalStmt.get() as { total: number };

    return { rank, totalPlayers: total };
  }
}
