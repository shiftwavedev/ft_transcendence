import type { Ball, Paddle, CollisionInfo } from '@ft-transcendence/shared';

/**
 * @brief Collision detection utility for game objects
 * @since 1.0.0
 */
export class CollisionDetector {
  /**
   * @brief Checks collision between ball and paddle
   * @param ball Ball object
   * @param paddle Paddle object
   * @returns Collision data if collision detected, null otherwise
   */
  checkBallPaddleCollision(ball: Ball, paddle: Paddle): CollisionInfo | null {
    // AABB + Circle collision detection
    const closestX = Math.max(paddle.x, Math.min(ball.x, paddle.x + paddle.width));
    const closestY = Math.max(paddle.y, Math.min(ball.y, paddle.y + paddle.height));

    const distance = Math.sqrt((ball.x - closestX) ** 2 + (ball.y - closestY) ** 2);

    if (distance < ball.radius) {
      return {
        collided: true,
        normal: { x: (ball.x - closestX) / distance, y: (ball.y - closestY) / distance },
        point: { x: closestX, y: closestY },
      };
    }
    return null;
  }

  /**
   * @brief Checks if ball hit top/bottom wall
   * @param ball Ball object
   * @param fieldHeight Height of playing field
   * @returns true if collision detected
   */
  checkWallCollision(ball: Ball, fieldHeight: number): boolean {
    return ball.y - ball.radius <= 0 || ball.y + ball.radius >= fieldHeight;
  }
}
