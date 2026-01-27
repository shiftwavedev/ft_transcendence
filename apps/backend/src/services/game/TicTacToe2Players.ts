import type { CellValue, GameState } from '@ft-transcendence/shared-types';

import { GameEngine } from './GameEngine.js';

export class TicTacToe2Players extends GameEngine {
  constructor(
    player1Id: number,
    player1Username: string,
    player2Id: number,
    player2Username: string
  ) {
    super();
    this.boardSize = 3;
    this.winCondition = 3;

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

  createEmptyBoard(): CellValue[][] {
    return Array(this.boardSize)
      .fill(null)
      .map(() => Array(this.boardSize).fill(null));
  }

  validateMove(playerId: number, row: number, col: number): boolean {
    // Vérifier si c'est le tour du joueur
    const playerIndex = this.state.players.findIndex((p) => p.userId === playerId);
    if (playerIndex !== this.state.currentPlayer) return false;

    // Vérifier si la partie est en cours
    if (this.state.status !== 'playing') return false;

    // Vérifier les limites du board
    if (row < 0 || row >= this.boardSize || col < 0 || col >= this.boardSize) return false;

    // Vérifier si la case est vide
    if (this.state.board[row]![col] !== null) return false;

    return true;
  }

  makeMove(playerId: number, row: number, col: number): GameState {
    if (!this.validateMove(playerId, row, col)) {
      throw new Error('Invalid move');
    }

    const playerIndex = this.state.players.findIndex((p) => p.userId === playerId);
    const symbol = this.state.players[playerIndex]!.symbol;

    // Appliquer le coup
    this.state.board[row]![col] = symbol;
    this.state.moveHistory.push({
      playerId,
      row,
      col,
      timestamp: Date.now(),
    });
    this.state.lastMoveAt = Date.now();

    // Vérifier victoire
    const result = this.checkWinner();
    if (result.winner !== null) {
      // Trouver le gagnant de la manche
      const winnerPlayer = this.state.players.find((p) => p.userId === result.winner);
      if (winnerPlayer) {
        // Incrémenter le score
        winnerPlayer.score = (winnerPlayer.score || 0) + 1;

        // Vérifier condition de victoire du BO3 (2 victoires)
        if (winnerPlayer.score >= 2) {
          this.state.status = 'finished';
          this.state.winner = result.winner;
          this.state.winningLine = result.line;
        } else {
          // La partie continue (Manche suivante)
          this.state.board = this.createEmptyBoard();
          this.state.winningLine = null;
          this.state.moveHistory = [];
          // Le perdant commence la manche suivante (ou on garde l'alternance)
          // Ici on laisse le checkWinner logic decider ou changement de joueur
        }
      }
    } else if (this.isBoardFull()) {
      // Match nul pour la manche : on recommence la manche sans changer les scores
      this.state.board = this.createEmptyBoard();
      this.state.winningLine = null;
      this.state.moveHistory = [];
    } else {
      this.state.currentPlayer = this.getNextPlayer();
    }

    return this.getState();
  }

  checkWinner(): { winner: number | null; line: [number, number][] | null } {
    const board = this.state.board;
    const lines: [number, number][][] = [];

    // Lignes horizontales
    for (let row = 0; row < this.boardSize; row++) {
      lines.push([
        [row, 0],
        [row, 1],
        [row, 2],
      ]);
    }
    // Lignes verticales
    for (let col = 0; col < this.boardSize; col++) {
      lines.push([
        [0, col],
        [1, col],
        [2, col],
      ]);
    }
    // Diagonales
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
    return (this.state.currentPlayer + 1) % 2;
  }

  private isBoardFull(): boolean {
    return this.state.board.every((row) => row.every((cell) => cell !== null));
  }
}
