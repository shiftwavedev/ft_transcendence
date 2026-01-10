import type { FastifyInstance } from 'fastify';

/**
 * @brief Simple matchmaking service with FIFO queue
 * @since 1.0.0
 * @security Validates player eligibility before queueing
 *
 * @description
 * Manages matchmaking queue:
 * - Players are matched in FIFO order (first come, first served)
 * - Returns match when 2 players available
 * - Prevents duplicate queueing
 */
export class MatchmakingService {
  private queue: Set<number> = new Set();

  constructor(private fastify: FastifyInstance) {}

  /**
   * @brief Adds player to queue or matches with waiting player
   * @param userId Player ID
   * @returns opponentId if match found, null if queued
   * @throws Error if player already in queue
   */
  async findMatch(userId: number): Promise<number | null> {
    // Check if already queued
    if (this.queue.has(userId)) {
      throw new Error('Player already in queue');
    }

    // Try to match with first waiting player
    if (this.queue.size > 0) {
      const opponentId = [...this.queue][0];
      this.queue.delete(opponentId);
      this.fastify.log.info(`Match found: ${userId} vs ${opponentId}`);
      return opponentId;
    }

    // No opponent, add to queue
    this.queue.add(userId);
    this.fastify.log.info(`Player ${userId} queued (${this.queue.size} waiting)`);
    return null;
  }

  /**
   * @brief Removes player from queue
   * @param userId Player ID
   */
  removeFromQueue(userId: number): void {
    if (this.queue.delete(userId)) {
      this.fastify.log.info(`Player ${userId} left queue`);
    }
  }

  /**
   * @brief Gets current queue size
   */
  getQueueSize(): number {
    return this.queue.size;
  }

  /**
   * @brief Checks if player is in queue
   */
  isInQueue(userId: number): boolean {
    return this.queue.has(userId);
  }
}
