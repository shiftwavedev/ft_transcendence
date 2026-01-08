import type { Ball, Vector2D } from '@ft-transcendence/shared';

export class PhysicsEngine {
  /**
   * @brief Updates ball position based on velocity
   * @param deltaTime Time elapsed since last update
   */
  updateBallPosition(ball: Ball, deltaTime: number): void {
    ball.x += ball.vx * deltaTime;
    ball.y += ball.vy * deltaTime;
  }

  /**
   * @brief Applies bounce physics using reflection formula
   * @param ball Ball object to update
   * @param collisionNormal Normalized vector perpendicular to collision surface
   *                        Example: {x: 1, y: 0} for right-facing surface (paddle)
   * @param speedMultiplier Optional speed increase factor (default: 1.05)
   * @since 1.0.0
   *
   * @description
   * Uses reflection formula: V' = V - 2(V·N)N
   * where V is velocity vector, N is normal vector, · is dot product
   */
  applyBounce(ball: Ball, collisionNormal: Vector2D, speedMultiplier = 1.05): void {
    // Calcul du produit scalaire (dot product): V·N
    const dotProduct = ball.vx * collisionNormal.x + ball.vy * collisionNormal.y;

    // Formule de réflexion: V' = V - 2(V·N)N
    ball.vx = (ball.vx - 2 * dotProduct * collisionNormal.x) * speedMultiplier;
    ball.vy = (ball.vy - 2 * dotProduct * collisionNormal.y) * speedMultiplier;
  }

  applyWallBounce(ball: Ball): void {
    ball.vy = -ball.vy;
  }

  /**
   * @brief Applies paddle bounce with spin effect
   * @param ball Ball object to update
   * @param paddle Paddle that was hit
   * @param collisionNormal Normal vector of paddle surface
   * @since 1.0.0
   *
   * @description
   * Adds spin based on where the ball hit the paddle (top/center/bottom)
   */
  applyPaddleBounce(
    ball: Ball,
    paddleY: number,
    paddleHeight: number,
    collisionNormal: Vector2D
  ): void {
    this.applyBounce(ball, collisionNormal);

    // Effet "spin" basé sur la position d'impact
    const relativeImpactY = (ball.y - paddleY) / paddleHeight; // 0 = top, 0.5 = center, 1 = bottom
    const spinFactor = (relativeImpactY - 0.5) * 2; // -1 à +1

    // Ajoute l'effet de spin à la vélocité verticale
    ball.vy += spinFactor * 2;
  }
}
