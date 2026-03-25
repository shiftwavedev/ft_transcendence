import type { GameState, CellValue } from '@ft-transcendence/shared-types';

export abstract class GameEngine {
  protected state: GameState;
  protected boardSize: number;
  protected winCondition: number;

  protected constructor() {
    this.boardSize = 3;
    this.winCondition = 3;
    this.state = {
      board: this.createEmptyBoard(),
      currentPlayer: -1,
      players: [],
      status: 'waiting',
      winner: null,
      winningLine: null,
      moveHistory: [],
      createdAt: Date.now(),
      lastMoveAt: Date.now(),
    };
  }

  abstract validateMove(playerId: number, row: number, col: number): boolean;
  abstract makeMove(playerId: number, row: number, col: number): GameState;
  abstract checkWinner(): { winner: number | null; line: [number, number][] | null };
  abstract getNextPlayer(): number;
  abstract startNextRound(): void;
  abstract isBoardFull(): boolean;

  createEmptyBoard(): CellValue[][] {
    return Array(this.boardSize)
      .fill(null)
      .map(() => Array(this.boardSize).fill(null));
  }

  getBoardSize(): number {
    return this.boardSize;
  }

  getState(): GameState {
    return { ...this.state };
  }

  isGameOver(): boolean {
    return this.state.status === 'finished' || this.state.status === 'abandoned';
  }
}
