import type { GameState } from '@ft-transcendence/shared-types';

export abstract class GameEngine {
  protected state: GameState | null;
  protected boardSize: number;
  protected winCondition: number;

  protected constructor() {
    this.boardSize = 3;
    this.winCondition = 3;
    this.state = null;
  }

  abstract validateMove(playerId: number, row: number, col: number): boolean;
  abstract makeMove(playerId: number, row: number, col: number): GameState;
  abstract checkWinner(): { winner: number | null; line: [number, number][] | null };
  abstract getNextPlayer(): number;

  getState(): GameState | null {
    if (!this.state) return null;
    return { ...this.state };
  }

  isGameOver(): boolean {
    return this.state?.status === 'finished' || this.state?.status === 'abandoned';
  }
}
