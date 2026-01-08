import type { GameState } from './types';

/**
 * @brief Renders all game entities on the canvas
 * @since 0.1.0
 */
export class Renderer {
  private ctx: CanvasRenderingContext2D;

  /**
   * @brief Initialize renderer with canvas context
   * @param ctx Canvas 2D rendering context
   */
  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  /**
   * @brief Render the entire game state
   * @param state Current game state
   */
  render(state: GameState): void {
    this.drawBackground();
    this.drawCenterLine();
    this.drawPaddle(state.paddle1);
    this.drawPaddle(state.paddle2);
    this.drawBall(state.ball);
    this.drawScore(state.score);

    if (state.status === 'waiting') {
      this.drawWaitingMessage();
    } else if (state.status === 'finished') {
      this.drawEndMessage(state.score);
    }
  }

  /**
   * @brief Draw background
   */
  private drawBackground(): void {
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(0, 0, this.ctx.canvas.width, this.ctx.canvas.height);
  }

  /**
   * @brief Draw center dashed line
   */
  private drawCenterLine(): void {
    const centerX = this.ctx.canvas.width / 2;
    const dashHeight = 10;
    const dashGap = 15;

    this.ctx.fillStyle = '#444';
    for (let y = 0; y < this.ctx.canvas.height; y += dashHeight + dashGap) {
      this.ctx.fillRect(centerX - 2, y, 4, dashHeight);
    }
  }

  /**
   * @brief Draw a paddle
   * @param paddle Paddle object
   */
  private drawPaddle(paddle: { x: number; y: number; width: number; height: number }): void {
    this.ctx.fillStyle = '#fff';
    this.ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
  }

  /**
   * @brief Draw the ball
   * @param ball Ball object
   */
  private drawBall(ball: { x: number; y: number; radius: number }): void {
    this.ctx.fillStyle = '#fff';
    this.ctx.beginPath();
    this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    this.ctx.fill();
  }

  /**
   * @brief Draw the score
   * @param score Score object
   */
  private drawScore(score: { player1: number; player2: number }): void {
    this.ctx.fillStyle = '#fff';
    this.ctx.font = '48px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';

    const centerX = this.ctx.canvas.width / 2;
    this.ctx.fillText(String(score.player1), centerX - 100, 20);
    this.ctx.fillText(String(score.player2), centerX + 100, 20);
  }

  /**
   * @brief Draw waiting message
   */
  private drawWaitingMessage(): void {
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    this.ctx.font = '24px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(
      'Waiting for players...',
      this.ctx.canvas.width / 2,
      this.ctx.canvas.height / 2
    );
  }

  /**
   * @brief Draw end game message
   * @param score Final score
   */
  private drawEndMessage(score: { player1: number; player2: number }): void {
    const winner = score.player1 > score.player2 ? 'Player 1' : 'Player 2';
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(0, 0, this.ctx.canvas.width, this.ctx.canvas.height);

    this.ctx.fillStyle = '#fff';
    this.ctx.font = '48px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(`${winner} Wins!`, this.ctx.canvas.width / 2, this.ctx.canvas.height / 2);
  }
}
