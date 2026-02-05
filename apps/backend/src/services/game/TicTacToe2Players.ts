import type { GameState } from '@ft-transcendence/shared-types';

import { BOARD_CONFIG, GAME_RULES } from './constants.js';
import { GameEngine } from './GameEngine.js';

export class TicTacToe2Players extends GameEngine {
  constructor(
    player1Id: number,
    player1Username: string,
    player2Id: number,
    player2Username: string
  ) {
    super();
    this.boardSize = BOARD_CONFIG.TWO_PLAYER.SIZE;
    this.winCondition = BOARD_CONFIG.TWO_PLAYER.WIN_CONDITION;

    this.state = {
      board: this.createEmptyBoard(),
      currentPlayer: 0,
      players: [
        { userId: player1Id, username: player1Username, symbol: 'X', connected: true, score: 0 },
        { userId: player2Id, username: player2Username, symbol: 'O', connected: true, score: 0 },
      ],
      status: 'playing',
      winner: null,
      winningLine: null,
      moveHistory: [],
      createdAt: Date.now(),
      lastMoveAt: Date.now(),
    };
  }

  validateMove(playerId: number, row: number, col: number): boolean {
    const playerIndex = this.state.players.findIndex((p) => p.userId === playerId);
    if (playerIndex !== this.state.currentPlayer) return false;

    if (this.state.status !== 'playing') return false;

    if (row < 0 || row >= this.boardSize || col < 0 || col >= this.boardSize) return false;

    if (this.state.board[row]![col] !== null) return false;

    return true;
  }

  makeMove(playerId: number, row: number, col: number): GameState {
    if (!this.validateMove(playerId, row, col)) {
      throw new Error('Invalid move');
    }

    const playerIndex = this.state.players.findIndex((p) => p.userId === playerId);
    const symbol = this.state.players[playerIndex]!.symbol;

    this.state.board[row]![col] = symbol;
    this.state.moveHistory.push({
      playerId,
      row,
      col,
      timestamp: Date.now(),
    });
    this.state.lastMoveAt = Date.now();

    const result = this.checkWinner();
    if (result.winner !== null) {
      const winnerPlayer = this.state.players.find((p) => p.userId === result.winner);
      if (winnerPlayer) {
        winnerPlayer.score = (winnerPlayer.score || 0) + 1;

        if (winnerPlayer.score >= GAME_RULES.BO3_WIN_THRESHOLD) {
          this.state.status = 'finished';
          this.state.winner = result.winner;
          this.state.winningLine = result.line;
        } else {
          this.state.winner = result.winner;
          this.state.winningLine = result.line;
        }
      }
    } else if (this.isBoardFull()) {
      // Draw: wait for next round to start
    } else {
      this.state.currentPlayer = this.getNextPlayer();
    }

    return this.getState();
  }

  /**
   * Checks for a winner on the game board
   *
   * Scans all rows, columns, and diagonals for winning combinations.
   * Updates game state with winner information and winning line coordinates.
   *
   * @returns Object containing winner's userId and winning line coordinates, or null if no winner
   */
  checkWinner(): { winner: number | null; line: [number, number][] | null } {
    const board = this.state.board;
    const lines: [number, number][][] = [];

    for (let row = 0; row < this.boardSize; row++) {
      lines.push([
        [row, 0],
        [row, 1],
        [row, 2],
      ]);
    }

    for (let col = 0; col < this.boardSize; col++) {
      lines.push([
        [0, col],
        [1, col],
        [2, col],
      ]);
    }

    lines.push([
      [0, 0],
      [1, 1],
      [2, 2],
    ]);
    lines.push([
      [0, 2],
      [1, 1],
      [2, 0],
    ]);

    for (const line of lines) {
      const [a, b, c] = line;
      const cellA = board[a![0]]![a![1]];
      const cellB = board[b![0]]![b![1]];
      const cellC = board[c![0]]![c![1]];

      if (cellA && cellA === cellB && cellB === cellC) {
        const winnerPlayer = this.state.players.find((p) => p.symbol === cellA);
        return { winner: winnerPlayer ? winnerPlayer.userId : null, line };
      }
    }

    return { winner: null, line: null };
  }

  getNextPlayer(): number {
    return (this.state.currentPlayer + 1) % BOARD_CONFIG.TWO_PLAYER.PLAYER_COUNT;
  }

  public isBoardFull(): boolean {
    return this.state.board.every((row) => row.every((cell) => cell !== null));
  }

  /**
   * Resets board state to start the next round
   *
   * Clears the board, resets round winner, and rotates starting player.
   * Maintains overall game scores and status.
   */
  startNextRound(): void {
    if (this.state.status !== 'playing') return;

    this.state.board = this.createEmptyBoard();
    this.state.winningLine = null;
    this.state.winner = null;
    this.state.moveHistory = [];
    this.state.currentPlayer = this.getNextPlayer();
  }
}
