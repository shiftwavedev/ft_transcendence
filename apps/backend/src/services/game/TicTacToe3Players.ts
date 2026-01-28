import type { GameState, PlayerSymbol } from '@ft-transcendence/shared-types';

import { GameEngine } from './GameEngine.js';

export class TicTacToe3Players extends GameEngine {
  constructor(
    player1Id: number,
    player1Username: string,
    player2Id: number,
    player2Username: string,
    player3Id: number,
    player3Username: string
  ) {
    super();
    this.boardSize = 4; // Grille 4x4 pour 3 joueurs
    this.winCondition = 3; // 3 alignés pour gagner

    this.state = {
      board: this.createEmptyBoard(),
      currentPlayer: 0,
      players: [
        { userId: player1Id, username: player1Username, symbol: 'X', connected: true, score: 0 },
        { userId: player2Id, username: player2Username, symbol: 'O', connected: true, score: 0 },
        { userId: player3Id, username: player3Username, symbol: 'Y', connected: true, score: 0 },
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
      this.state.status = 'finished';
      this.state.winner = result.winner;
      this.state.winningLine = result.line;
    } else if (this.isBoardFull()) {
      this.state.status = 'finished';
      this.state.winner = null;
    } else {
      this.state.currentPlayer = this.getNextPlayer();
    }

    return this.getState();
  }

  checkWinner(): { winner: number | null; line: [number, number][] | null } {
    const board = this.state.board;
    const size = this.boardSize;
    const win = this.winCondition;

    // Vérifier toutes les lignes possibles de 3
    const checkLine = (cells: [number, number][]): PlayerSymbol | null => {
      const values = cells.map(([r, c]) => board[r]![c]);
      if (values[0] && values.every((v) => v === values[0])) {
        return values[0];
      }
      return null;
    };

    // Horizontales
    for (let row = 0; row < size; row++) {
      for (let col = 0; col <= size - win; col++) {
        const line: [number, number][] = [];
        for (let i = 0; i < win; i++) {
          line.push([row, col + i]);
        }
        const winner = checkLine(line);
        if (winner) {
          const winnerIndex = this.state.players.findIndex((p) => p.symbol === winner);
          return { winner: winnerIndex, line };
        }
      }
    }

    // Verticales
    for (let col = 0; col < size; col++) {
      for (let row = 0; row <= size - win; row++) {
        const line: [number, number][] = [];
        for (let i = 0; i < win; i++) {
          line.push([row + i, col]);
        }
        const winner = checkLine(line);
        if (winner) {
          const winnerIndex = this.state.players.findIndex((p) => p.symbol === winner);
          return { winner: winnerIndex, line };
        }
      }
    }

    // Diagonales (↘)
    for (let row = 0; row <= size - win; row++) {
      for (let col = 0; col <= size - win; col++) {
        const line: [number, number][] = [];
        for (let i = 0; i < win; i++) {
          line.push([row + i, col + i]);
        }
        const winner = checkLine(line);
        if (winner) {
          const winnerIndex = this.state.players.findIndex((p) => p.symbol === winner);
          return { winner: winnerIndex, line };
        }
      }
    }

    // Diagonales (↙)
    for (let row = 0; row <= size - win; row++) {
      for (let col = win - 1; col < size; col++) {
        const line: [number, number][] = [];
        for (let i = 0; i < win; i++) {
          line.push([row + i, col - i]);
        }
        const winner = checkLine(line);
        if (winner) {
          const winnerIndex = this.state.players.findIndex((p) => p.symbol === winner);
          return { winner: winnerIndex, line };
        }
      }
    }

    return { winner: null, line: null };
  }

  getNextPlayer(): number {
    return (this.state.currentPlayer + 1) % 3;
  }

  isBoardFull(): boolean {
    return this.state.board.every((row) => row.every((cell) => cell !== null));
  }

  startNextRound(): void {
    if (this.state.status !== 'playing') return;

    // Reset du board pour la manche suivante
    this.state.board = this.createEmptyBoard();
    this.state.winningLine = null;
    this.state.winner = null; // Important: reset du winner de la manche précédente
    this.state.moveHistory = [];

    // Changement de joueur pour commencer (perdant commence, ou alternance simple)
    // Ici on fait simple: le joueur suivant commence
    this.state.currentPlayer = this.getNextPlayer();
  }
}
