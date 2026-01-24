# Guide Complet - Implémentation du Jeu Tic-Tac-Toe

## Description

Implémentation du gameplay principal utilisant HTML5 Canvas et une logique de jeu partagée entre client et serveur. Support de deux modes de jeu : **1v1 (2 joueurs)** et **1v1v1 (3 joueurs)**.

## Contexte/Contraintes

- Parties en direct entre joueurs sur des devices indépendants (remote play)
- Règles claires et synchronisation en temps réel
- WebSockets pour la communication bidirectionnelle
- Architecture basée sur l'infrastructure existante (`@fastify/websocket`)

---

## Table des Matières

1. [Architecture Globale](#1-architecture-globale)
2. [Logique de Jeu Backend](#2-logique-de-jeu-backend)
3. [Rendu Client Frontend](#3-rendu-client-frontend)
4. [Infrastructure WebSocket](#4-infrastructure-websocket)
5. [Schéma Base de Données](#5-schéma-base-de-données)
6. [Répartition des Tâches](#6-répartition-des-tâches)
7. [Checklist d'Implémentation](#7-checklist-dimplémentation)

---

## 1. Architecture Globale

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         DEVICE A (Joueur 1)                              │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  Frontend React                                                  │    │
│  │  ├── GameCanvas.tsx (HTML5 Canvas)                              │    │
│  │  ├── useGame.ts (Hook WebSocket jeu)                            │    │
│  │  └── GameLobby.tsx (Matchmaking/Rooms)                          │    │
│  └─────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ WebSocket (wss://)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         BACKEND (Fastify)                                │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  routes/game.ts                                                  │    │
│  │  ├── /ws/game/:roomId (WebSocket endpoint)                      │    │
│  │  ├── /api/game/create (Créer partie)                            │    │
│  │  ├── /api/game/join/:roomId (Rejoindre)                         │    │
│  │  └── /api/game/history (Historique)                             │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  services/GameEngine.ts                                          │    │
│  │  ├── TicTacToe2Players (Logique 1v1)                            │    │
│  │  ├── TicTacToe3Players (Logique 1v1v1)                          │    │
│  │  └── GameRoom (Gestion salles)                                  │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  SQLite Database                                                 │    │
│  │  ├── Games (Parties en cours/terminées)                         │    │
│  │  ├── GameMoves (Historique coups)                               │    │
│  │  └── PlayerStats (Statistiques)                                 │    │
│  └─────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ WebSocket (wss://)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    DEVICE B & C (Joueurs 2 & 3)                          │
│                    (Même architecture que Device A)                      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Logique de Jeu Backend

### 2.1 Structure des Fichiers Backend

```
apps/backend/src/
├── routes/
│   └── game.ts                    # Endpoints REST + WebSocket
├── services/
│   └── game/
│       ├── GameEngine.ts          # Classe abstraite moteur de jeu
│       ├── TicTacToe2Players.ts   # Logique 1v1
│       ├── TicTacToe3Players.ts   # Logique 1v1v1
│       ├── GameRoom.ts            # Gestion des salles
│       └── GameManager.ts         # Gestionnaire global des parties
└── db/
    └── schema.sql                 # (Ajout tables Games, GameMoves, PlayerStats)
```

### 2.2 Moteur de Jeu - Classe Abstraite

```typescript
// services/game/GameEngine.ts

export type PlayerSymbol = 'X' | 'O' | 'Y'; // Y pour le 3ème joueur
export type CellValue = PlayerSymbol | null;
export type GameStatus = 'waiting' | 'playing' | 'finished' | 'abandoned';

export interface GameState {
  board: CellValue[][];
  currentPlayer: number;          // Index du joueur (0, 1, 2)
  players: PlayerInfo[];
  status: GameStatus;
  winner: number | null;          // Index du gagnant ou null (draw)
  winningLine: [number, number][] | null;
  moveHistory: GameMove[];
  createdAt: number;
  lastMoveAt: number;
}

export interface PlayerInfo {
  userId: number;
  username: string;
  symbol: PlayerSymbol;
  connected: boolean;
}

export interface GameMove {
  playerId: number;
  row: number;
  col: number;
  timestamp: number;
}

export abstract class GameEngine {
  protected state: GameState;
  protected boardSize: number;
  protected winCondition: number;  // Nombre de symboles alignés pour gagner

  abstract validateMove(playerId: number, row: number, col: number): boolean;
  abstract makeMove(playerId: number, row: number, col: number): GameState;
  abstract checkWinner(): { winner: number | null; line: [number, number][] | null };
  abstract getNextPlayer(): number;

  getState(): GameState {
    return { ...this.state };
  }

  isGameOver(): boolean {
    return this.state.status === 'finished' || this.state.status === 'abandoned';
  }
}
```

### 2.3 Logique 1v1 (2 Joueurs)

```typescript
// services/game/TicTacToe2Players.ts

import { GameEngine, GameState, CellValue, PlayerSymbol } from './GameEngine.js';

export class TicTacToe2Players extends GameEngine {
  constructor(player1Id: number, player1Username: string,
              player2Id: number, player2Username: string) {
    super();
    this.boardSize = 3;
    this.winCondition = 3;

    this.state = {
      board: this.createEmptyBoard(),
      currentPlayer: 0,
      players: [
        { userId: player1Id, username: player1Username, symbol: 'X', connected: true },
        { userId: player2Id, username: player2Username, symbol: 'O', connected: true },
      ],
      status: 'playing',
      winner: null,
      winningLine: null,
      moveHistory: [],
      createdAt: Date.now(),
      lastMoveAt: Date.now(),
    };
  }

  private createEmptyBoard(): CellValue[][] {
    return Array(this.boardSize).fill(null).map(() =>
      Array(this.boardSize).fill(null)
    );
  }

  validateMove(playerId: number, row: number, col: number): boolean {
    // Vérifier si c'est le tour du joueur
    const playerIndex = this.state.players.findIndex(p => p.userId === playerId);
    if (playerIndex !== this.state.currentPlayer) return false;

    // Vérifier si la partie est en cours
    if (this.state.status !== 'playing') return false;

    // Vérifier les limites du board
    if (row < 0 || row >= this.boardSize || col < 0 || col >= this.boardSize) return false;

    // Vérifier si la case est vide
    if (this.state.board[row][col] !== null) return false;

    return true;
  }

  makeMove(playerId: number, row: number, col: number): GameState {
    if (!this.validateMove(playerId, row, col)) {
      throw new Error('Invalid move');
    }

    const playerIndex = this.state.players.findIndex(p => p.userId === playerId);
    const symbol = this.state.players[playerIndex].symbol;

    // Appliquer le coup
    this.state.board[row][col] = symbol;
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
      this.state.status = 'finished';
      this.state.winner = result.winner;
      this.state.winningLine = result.line;
    } else if (this.isBoardFull()) {
      this.state.status = 'finished';
      this.state.winner = null; // Match nul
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
      lines.push([[row, 0], [row, 1], [row, 2]]);
    }
    // Lignes verticales
    for (let col = 0; col < this.boardSize; col++) {
      lines.push([[0, col], [1, col], [2, col]]);
    }
    // Diagonales
    lines.push([[0, 0], [1, 1], [2, 2]]);
    lines.push([[0, 2], [1, 1], [2, 0]]);

    for (const line of lines) {
      const [a, b, c] = line;
      const cellA = board[a[0]][a[1]];
      const cellB = board[b[0]][b[1]];
      const cellC = board[c[0]][c[1]];

      if (cellA && cellA === cellB && cellB === cellC) {
        const winnerIndex = this.state.players.findIndex(p => p.symbol === cellA);
        return { winner: winnerIndex, line };
      }
    }

    return { winner: null, line: null };
  }

  getNextPlayer(): number {
    return (this.state.currentPlayer + 1) % 2;
  }

  private isBoardFull(): boolean {
    return this.state.board.every(row => row.every(cell => cell !== null));
  }
}
```

### 2.4 Logique 1v1v1 (3 Joueurs)

```typescript
// services/game/TicTacToe3Players.ts

import { GameEngine, GameState, CellValue, PlayerSymbol } from './GameEngine.js';

/**
 * Tic-Tac-Toe 3 joueurs
 * - Grille 4x4 (plus grande pour équilibrer)
 * - 3 symboles alignés pour gagner
 * - Rotation des tours: X → O → Y → X → ...
 */
export class TicTacToe3Players extends GameEngine {
  constructor(
    player1Id: number, player1Username: string,
    player2Id: number, player2Username: string,
    player3Id: number, player3Username: string
  ) {
    super();
    this.boardSize = 4;      // Grille 4x4 pour 3 joueurs
    this.winCondition = 3;   // 3 alignés pour gagner

    this.state = {
      board: this.createEmptyBoard(),
      currentPlayer: 0,
      players: [
        { userId: player1Id, username: player1Username, symbol: 'X', connected: true },
        { userId: player2Id, username: player2Username, symbol: 'O', connected: true },
        { userId: player3Id, username: player3Username, symbol: 'Y', connected: true },
      ],
      status: 'playing',
      winner: null,
      winningLine: null,
      moveHistory: [],
      createdAt: Date.now(),
      lastMoveAt: Date.now(),
    };
  }

  private createEmptyBoard(): CellValue[][] {
    return Array(this.boardSize).fill(null).map(() =>
      Array(this.boardSize).fill(null)
    );
  }

  validateMove(playerId: number, row: number, col: number): boolean {
    const playerIndex = this.state.players.findIndex(p => p.userId === playerId);
    if (playerIndex !== this.state.currentPlayer) return false;
    if (this.state.status !== 'playing') return false;
    if (row < 0 || row >= this.boardSize || col < 0 || col >= this.boardSize) return false;
    if (this.state.board[row][col] !== null) return false;
    return true;
  }

  makeMove(playerId: number, row: number, col: number): GameState {
    if (!this.validateMove(playerId, row, col)) {
      throw new Error('Invalid move');
    }

    const playerIndex = this.state.players.findIndex(p => p.userId === playerId);
    const symbol = this.state.players[playerIndex].symbol;

    this.state.board[row][col] = symbol;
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
      const values = cells.map(([r, c]) => board[r][c]);
      if (values[0] && values.every(v => v === values[0])) {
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
          const winnerIndex = this.state.players.findIndex(p => p.symbol === winner);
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
          const winnerIndex = this.state.players.findIndex(p => p.symbol === winner);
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
          const winnerIndex = this.state.players.findIndex(p => p.symbol === winner);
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
          const winnerIndex = this.state.players.findIndex(p => p.symbol === winner);
          return { winner: winnerIndex, line };
        }
      }
    }

    return { winner: null, line: null };
  }

  getNextPlayer(): number {
    return (this.state.currentPlayer + 1) % 3;
  }

  private isBoardFull(): boolean {
    return this.state.board.every(row => row.every(cell => cell !== null));
  }
}
```

### 2.5 Gestionnaire de Salles (GameRoom)

```typescript
// services/game/GameRoom.ts

import type { WebSocket } from '@fastify/websocket';
import { GameEngine, GameState, PlayerInfo } from './GameEngine.js';
import { TicTacToe2Players } from './TicTacToe2Players.js';
import { TicTacToe3Players } from './TicTacToe3Players.js';

export type GameMode = '1v1' | '1v1v1';

interface ConnectedPlayer {
  socket: WebSocket;
  userId: number;
  username: string;
}

export class GameRoom {
  public readonly roomId: string;
  public readonly mode: GameMode;
  public readonly maxPlayers: number;

  private engine: GameEngine | null = null;
  private players: Map<number, ConnectedPlayer> = new Map();
  private creatorId: number;

  constructor(roomId: string, mode: GameMode, creatorId: number) {
    this.roomId = roomId;
    this.mode = mode;
    this.maxPlayers = mode === '1v1' ? 2 : 3;
    this.creatorId = creatorId;
  }

  addPlayer(socket: WebSocket, userId: number, username: string): boolean {
    if (this.players.size >= this.maxPlayers) return false;
    if (this.players.has(userId)) return false;

    this.players.set(userId, { socket, userId, username });

    // Démarrer la partie si tous les joueurs sont présents
    if (this.players.size === this.maxPlayers) {
      this.startGame();
    }

    return true;
  }

  removePlayer(userId: number): void {
    this.players.delete(userId);

    // Marquer le joueur comme déconnecté dans le state
    if (this.engine) {
      const state = this.engine.getState();
      const player = state.players.find(p => p.userId === userId);
      if (player) {
        player.connected = false;
      }
    }
  }

  private startGame(): void {
    const playerList = Array.from(this.players.values());

    if (this.mode === '1v1') {
      this.engine = new TicTacToe2Players(
        playerList[0].userId, playerList[0].username,
        playerList[1].userId, playerList[1].username
      );
    } else {
      this.engine = new TicTacToe3Players(
        playerList[0].userId, playerList[0].username,
        playerList[1].userId, playerList[1].username,
        playerList[2].userId, playerList[2].username
      );
    }

    this.broadcastState('game_start');
  }

  handleMove(userId: number, row: number, col: number): void {
    if (!this.engine) return;

    try {
      const newState = this.engine.makeMove(userId, row, col);
      this.broadcastState('game_update');

      if (this.engine.isGameOver()) {
        this.broadcastState('game_end');
      }
    } catch (error) {
      // Coup invalide - notifier uniquement le joueur concerné
      const player = this.players.get(userId);
      if (player) {
        this.sendToPlayer(player.socket, {
          type: 'error',
          payload: { message: 'Invalid move' }
        });
      }
    }
  }

  getState(): GameState | null {
    return this.engine?.getState() ?? null;
  }

  getPlayerCount(): number {
    return this.players.size;
  }

  isWaitingForPlayers(): boolean {
    return this.players.size < this.maxPlayers;
  }

  private broadcastState(eventType: string): void {
    const message = {
      type: eventType,
      payload: {
        roomId: this.roomId,
        state: this.engine?.getState(),
      }
    };

    const data = JSON.stringify(message);
    for (const [, player] of this.players) {
      if (player.socket.readyState === 1) {
        player.socket.send(data);
      }
    }
  }

  broadcast(message: object): void {
    const data = JSON.stringify(message);
    for (const [, player] of this.players) {
      if (player.socket.readyState === 1) {
        player.socket.send(data);
      }
    }
  }

  private sendToPlayer(socket: WebSocket, message: object): void {
    if (socket.readyState === 1) {
      socket.send(JSON.stringify(message));
    }
  }
}
```

### 2.6 Gestionnaire Global (GameManager)

```typescript
// services/game/GameManager.ts

import type { WebSocket } from '@fastify/websocket';
import { GameRoom, GameMode } from './GameRoom.js';
import { randomUUID } from 'crypto';

export class GameManager {
  private static instance: GameManager;
  private rooms: Map<string, GameRoom> = new Map();

  private constructor() {}

  static getInstance(): GameManager {
    if (!GameManager.instance) {
      GameManager.instance = new GameManager();
    }
    return GameManager.instance;
  }

  createRoom(mode: GameMode, creatorId: number): GameRoom {
    const roomId = randomUUID().slice(0, 8).toUpperCase();
    const room = new GameRoom(roomId, mode, creatorId);
    this.rooms.set(roomId, room);
    return room;
  }

  getRoom(roomId: string): GameRoom | undefined {
    return this.rooms.get(roomId);
  }

  joinRoom(roomId: string, socket: WebSocket, userId: number, username: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    return room.addPlayer(socket, userId, username);
  }

  leaveRoom(roomId: string, userId: number): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.removePlayer(userId);

      // Supprimer la salle si vide
      if (room.getPlayerCount() === 0) {
        this.rooms.delete(roomId);
      }
    }
  }

  getAvailableRooms(mode?: GameMode): { roomId: string; mode: GameMode; players: number; maxPlayers: number }[] {
    const available: { roomId: string; mode: GameMode; players: number; maxPlayers: number }[] = [];

    for (const [roomId, room] of this.rooms) {
      if (room.isWaitingForPlayers()) {
        if (!mode || room.mode === mode) {
          available.push({
            roomId,
            mode: room.mode,
            players: room.getPlayerCount(),
            maxPlayers: room.maxPlayers,
          });
        }
      }
    }

    return available;
  }

  deleteRoom(roomId: string): void {
    this.rooms.delete(roomId);
  }
}
```

---

## 3. Rendu Client Frontend

### 3.1 Structure des Fichiers Frontend

```
apps/frontend/src/
├── pages/
│   ├── GamePage.tsx               # Page principale du jeu
│   └── GameLobbyPage.tsx          # Lobby/Matchmaking
├── components/
│   └── game/
│       ├── GameCanvas.tsx         # Rendu Canvas HTML5
│       ├── GameBoard.tsx          # Wrapper du board
│       ├── GameControls.tsx       # Boutons/Actions
│       ├── GameStatus.tsx         # Affichage état partie
│       ├── PlayerList.tsx         # Liste des joueurs
│       └── RoomList.tsx           # Liste des salles disponibles
├── hooks/
│   └── useGame.ts                 # Hook WebSocket jeu
└── lib/
    └── gameApi.ts                 # API REST jeu
```

### 3.2 Hook useGame (WebSocket)

```typescript
// hooks/useGame.ts

import { useCallback, useEffect, useRef, useState } from 'react';

export type GameStatus = 'idle' | 'connecting' | 'waiting' | 'playing' | 'finished' | 'error';

export interface PlayerInfo {
  userId: number;
  username: string;
  symbol: 'X' | 'O' | 'Y';
  connected: boolean;
}

export interface GameState {
  board: (string | null)[][];
  currentPlayer: number;
  players: PlayerInfo[];
  status: string;
  winner: number | null;
  winningLine: [number, number][] | null;
}

interface UseGameReturn {
  gameState: GameState | null;
  status: GameStatus;
  roomId: string | null;
  error: string | null;
  myPlayerIndex: number | null;
  isMyTurn: boolean;

  // Actions
  createRoom: (mode: '1v1' | '1v1v1') => Promise<string>;
  joinRoom: (roomId: string) => void;
  leaveRoom: () => void;
  makeMove: (row: number, col: number) => void;
}

export function useGame(userId: number): UseGameReturn {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [status, setStatus] = useState<GameStatus>('idle');
  const [roomId, setRoomId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [myPlayerIndex, setMyPlayerIndex] = useState<number | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Calculer si c'est mon tour
  const isMyTurn = gameState !== null &&
                   myPlayerIndex !== null &&
                   gameState.currentPlayer === myPlayerIndex &&
                   gameState.status === 'playing';

  // Créer une salle
  const createRoom = useCallback(async (mode: '1v1' | '1v1v1'): Promise<string> => {
    const response = await fetch('/api/game/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ mode }),
    });

    if (!response.ok) {
      throw new Error('Failed to create room');
    }

    const data = await response.json();
    return data.data.roomId;
  }, []);

  // Connexion WebSocket à une salle
  const joinRoom = useCallback((targetRoomId: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.close();
    }

    setStatus('connecting');
    setError(null);
    setRoomId(targetRoomId);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/game/${targetRoomId}`;

    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      setStatus('waiting');
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case 'room_joined':
            setMyPlayerIndex(data.payload.playerIndex);
            if (data.payload.state) {
              setGameState(data.payload.state);
            }
            break;

          case 'player_joined':
            // Un autre joueur a rejoint
            console.log(`${data.payload.username} joined the room`);
            break;

          case 'game_start':
            setStatus('playing');
            setGameState(data.payload.state);
            break;

          case 'game_update':
            setGameState(data.payload.state);
            break;

          case 'game_end':
            setStatus('finished');
            setGameState(data.payload.state);
            break;

          case 'player_left':
            // Gérer la déconnexion d'un joueur
            if (data.payload.state) {
              setGameState(data.payload.state);
            }
            break;

          case 'error':
            setError(data.payload.message);
            break;
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    };

    socket.onclose = () => {
      setStatus('idle');
      socketRef.current = null;
    };

    socket.onerror = () => {
      setStatus('error');
      setError('Connection error');
    };
  }, []);

  // Quitter la salle
  const leaveRoom = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close();
    }
    setRoomId(null);
    setGameState(null);
    setMyPlayerIndex(null);
    setStatus('idle');
  }, []);

  // Jouer un coup
  const makeMove = useCallback((row: number, col: number) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'move',
        payload: { row, col },
      }));
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  return {
    gameState,
    status,
    roomId,
    error,
    myPlayerIndex,
    isMyTurn,
    createRoom,
    joinRoom,
    leaveRoom,
    makeMove,
  };
}
```

### 3.3 Composant GameCanvas (HTML5 Canvas)

```tsx
// components/game/GameCanvas.tsx

import { useRef, useEffect, useCallback } from 'react';

interface GameCanvasProps {
  board: (string | null)[][];
  winningLine: [number, number][] | null;
  onCellClick: (row: number, col: number) => void;
  isMyTurn: boolean;
  disabled: boolean;
}

// Couleurs pour chaque symbole
const SYMBOL_COLORS: Record<string, string> = {
  X: '#3B82F6',  // Bleu
  O: '#EF4444',  // Rouge
  Y: '#10B981',  // Vert
};

export function GameCanvas({
  board,
  winningLine,
  onCellClick,
  isMyTurn,
  disabled
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boardSize = board.length;

  // Taille du canvas et des cellules
  const CANVAS_SIZE = 400;
  const CELL_SIZE = CANVAS_SIZE / boardSize;
  const LINE_WIDTH = 3;
  const PADDING = 15;

  // Dessiner le plateau
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Background
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Dessiner la grille
    ctx.strokeStyle = '#4B5563';
    ctx.lineWidth = 2;

    for (let i = 1; i < boardSize; i++) {
      // Lignes verticales
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
      ctx.stroke();

      // Lignes horizontales
      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
      ctx.stroke();
    }

    // Dessiner les symboles
    for (let row = 0; row < boardSize; row++) {
      for (let col = 0; col < boardSize; col++) {
        const symbol = board[row][col];
        if (symbol) {
          drawSymbol(ctx, row, col, symbol);
        }
      }
    }

    // Dessiner la ligne gagnante
    if (winningLine && winningLine.length > 0) {
      drawWinningLine(ctx, winningLine);
    }
  }, [board, winningLine, boardSize]);

  // Dessiner un symbole
  const drawSymbol = (ctx: CanvasRenderingContext2D, row: number, col: number, symbol: string) => {
    const centerX = col * CELL_SIZE + CELL_SIZE / 2;
    const centerY = row * CELL_SIZE + CELL_SIZE / 2;
    const size = CELL_SIZE - PADDING * 2;

    ctx.strokeStyle = SYMBOL_COLORS[symbol] || '#FFFFFF';
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineCap = 'round';

    if (symbol === 'X') {
      // Dessiner X
      ctx.beginPath();
      ctx.moveTo(centerX - size / 2, centerY - size / 2);
      ctx.lineTo(centerX + size / 2, centerY + size / 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(centerX + size / 2, centerY - size / 2);
      ctx.lineTo(centerX - size / 2, centerY + size / 2);
      ctx.stroke();
    } else if (symbol === 'O') {
      // Dessiner O
      ctx.beginPath();
      ctx.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (symbol === 'Y') {
      // Dessiner Y (triangle)
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - size / 2);
      ctx.lineTo(centerX - size / 2, centerY + size / 2);
      ctx.lineTo(centerX + size / 2, centerY + size / 2);
      ctx.closePath();
      ctx.stroke();
    }
  };

  // Dessiner la ligne gagnante
  const drawWinningLine = (ctx: CanvasRenderingContext2D, line: [number, number][]) => {
    if (line.length < 2) return;

    const [startRow, startCol] = line[0];
    const [endRow, endCol] = line[line.length - 1];

    const startX = startCol * CELL_SIZE + CELL_SIZE / 2;
    const startY = startRow * CELL_SIZE + CELL_SIZE / 2;
    const endX = endCol * CELL_SIZE + CELL_SIZE / 2;
    const endY = endRow * CELL_SIZE + CELL_SIZE / 2;

    ctx.strokeStyle = '#FBBF24'; // Jaune/Or
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  };

  // Gérer le clic sur le canvas
  const handleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (disabled || !isMyTurn) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const col = Math.floor(x / CELL_SIZE);
    const row = Math.floor(y / CELL_SIZE);

    if (row >= 0 && row < boardSize && col >= 0 && col < boardSize) {
      if (board[row][col] === null) {
        onCellClick(row, col);
      }
    }
  };

  // Re-render when board changes
  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_SIZE}
      height={CANVAS_SIZE}
      onClick={handleClick}
      style={{
        cursor: isMyTurn && !disabled ? 'pointer' : 'default',
        borderRadius: '8px',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      }}
    />
  );
}
```

### 3.4 Page de Jeu Complète

```tsx
// pages/GamePage.tsx

import { useParams, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useGame } from '../hooks/useGame';
import { GameCanvas } from '../components/game/GameCanvas';

export function GamePage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    gameState,
    status,
    error,
    myPlayerIndex,
    isMyTurn,
    joinRoom,
    leaveRoom,
    makeMove,
  } = useGame(user?.id ?? 0);

  // Rejoindre la salle au chargement
  useEffect(() => {
    if (roomId && user) {
      joinRoom(roomId);
    }

    return () => {
      leaveRoom();
    };
  }, [roomId, user, joinRoom, leaveRoom]);

  if (!user) {
    return <div>Please login to play</div>;
  }

  const handleCellClick = (row: number, col: number) => {
    makeMove(row, col);
  };

  const handleLeave = () => {
    leaveRoom();
    navigate('/lobby');
  };

  // Status messages
  const getStatusMessage = () => {
    switch (status) {
      case 'connecting':
        return 'Connecting...';
      case 'waiting':
        return `Waiting for players... (${gameState?.players.length ?? 0}/${gameState?.players.length === 2 ? 2 : 3})`;
      case 'playing':
        if (isMyTurn) {
          return "Your turn!";
        }
        const currentPlayer = gameState?.players[gameState.currentPlayer];
        return `${currentPlayer?.username}'s turn`;
      case 'finished':
        if (gameState?.winner === null) {
          return "It's a draw!";
        }
        const winner = gameState?.players[gameState.winner];
        if (gameState?.winner === myPlayerIndex) {
          return "You won!";
        }
        return `${winner?.username} won!`;
      case 'error':
        return `Error: ${error}`;
      default:
        return '';
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 p-8">
      {/* Header */}
      <div className="flex justify-between items-center w-full max-w-md">
        <h1 className="text-2xl font-bold">Room: {roomId}</h1>
        <button
          onClick={handleLeave}
          className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          Leave
        </button>
      </div>

      {/* Player List */}
      {gameState && (
        <div className="flex gap-4">
          {gameState.players.map((player, index) => (
            <div
              key={player.userId}
              className={`px-4 py-2 rounded ${
                index === gameState.currentPlayer && status === 'playing'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-700 text-gray-300'
              } ${!player.connected ? 'opacity-50' : ''}`}
            >
              <span style={{ color: SYMBOL_COLORS[player.symbol] }}>
                {player.symbol}
              </span>
              {' '}{player.username}
              {index === myPlayerIndex && ' (You)'}
              {!player.connected && ' (Disconnected)'}
            </div>
          ))}
        </div>
      )}

      {/* Status */}
      <div className="text-xl font-semibold">
        {getStatusMessage()}
      </div>

      {/* Game Board */}
      {gameState && (
        <GameCanvas
          board={gameState.board}
          winningLine={gameState.winningLine}
          onCellClick={handleCellClick}
          isMyTurn={isMyTurn}
          disabled={status !== 'playing'}
        />
      )}

      {/* Play Again */}
      {status === 'finished' && (
        <button
          onClick={handleLeave}
          className="px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600"
        >
          Back to Lobby
        </button>
      )}
    </div>
  );
}

const SYMBOL_COLORS: Record<string, string> = {
  X: '#3B82F6',
  O: '#EF4444',
  Y: '#10B981',
};
```

---

## 4. Infrastructure WebSocket

### 4.1 Route WebSocket Backend

```typescript
// routes/game.ts

import type { WebSocket } from '@fastify/websocket';
import type { JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { GameManager } from '../services/game/GameManager.js';

// Schémas de validation
const createGameSchema = z.object({
  mode: z.enum(['1v1', '1v1v1']),
});

const gameClientMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('move'),
    payload: z.object({
      row: z.number().int().min(0),
      col: z.number().int().min(0),
    }),
  }),
  z.object({
    type: z.literal('leave'),
  }),
]);

export async function registerGameRoutes(fastify: FastifyInstance): Promise<void> {
  const gameManager = GameManager.getInstance();

  /**
   * POST /api/game/create - Créer une nouvelle partie
   */
  fastify.withTypeProvider<ZodTypeProvider>().post(
    '/api/game/create',
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: createGameSchema,
      },
    },
    async (request, reply) => {
      const user = request.user as JwtPayload;
      const { mode } = request.body;

      const room = gameManager.createRoom(mode, user.id);

      return reply.send({
        statusCode: 200,
        data: {
          roomId: room.roomId,
          mode: room.mode,
        },
      });
    }
  );

  /**
   * GET /api/game/rooms - Liste des salles disponibles
   */
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/game/rooms',
    {
      onRequest: [fastify.authenticate],
    },
    async (_, reply) => {
      const rooms = gameManager.getAvailableRooms();

      return reply.send({
        statusCode: 200,
        data: { rooms },
      });
    }
  );

  /**
   * WebSocket /ws/game/:roomId - Connexion temps réel à une partie
   */
  fastify.get(
    '/ws/game/:roomId',
    { websocket: true },
    async (socket: WebSocket, request) => {
      const { roomId } = request.params as { roomId: string };
      let user: JwtPayload | null = null;

      // Authentification
      try {
        const authToken = request.cookies.authToken;
        if (!authToken) {
          socket.send(JSON.stringify({ type: 'error', payload: { message: 'Unauthorized' } }));
          socket.close();
          return;
        }

        const cookieValue = fastify.unsignCookie(authToken);
        if (!cookieValue.valid || !cookieValue.value) {
          socket.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid token' } }));
          socket.close();
          return;
        }

        const payload = fastify.jwt.verify(cookieValue.value) as JwtPayload;
        if (payload.typ !== 'access') {
          socket.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid token type' } }));
          socket.close();
          return;
        }

        user = payload;
      } catch (error) {
        fastify.log.error(error);
        socket.send(JSON.stringify({ type: 'error', payload: { message: 'Authentication failed' } }));
        socket.close();
        return;
      }

      // Rejoindre la salle
      const room = gameManager.getRoom(roomId);
      if (!room) {
        socket.send(JSON.stringify({ type: 'error', payload: { message: 'Room not found' } }));
        socket.close();
        return;
      }

      const joined = room.addPlayer(socket, user.id, user.username);
      if (!joined) {
        socket.send(JSON.stringify({ type: 'error', payload: { message: 'Room is full' } }));
        socket.close();
        return;
      }

      // Confirmer la connexion
      const state = room.getState();
      const playerIndex = state?.players.findIndex(p => p.userId === user!.id) ?? -1;

      socket.send(JSON.stringify({
        type: 'room_joined',
        payload: {
          roomId,
          playerIndex,
          state,
        },
      }));

      // Notifier les autres joueurs
      room.broadcast({
        type: 'player_joined',
        payload: {
          userId: user.id,
          username: user.username,
        },
      });

      fastify.log.info({ userId: user.id, username: user.username, roomId }, 'User joined game room');

      // Gérer les messages entrants
      socket.on('message', async (rawData: Buffer | ArrayBuffer | Buffer[]) => {
        try {
          const data = JSON.parse(rawData.toString());
          const parsed = gameClientMessageSchema.safeParse(data);

          if (!parsed.success) {
            socket.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid message format' } }));
            return;
          }

          const message = parsed.data;

          switch (message.type) {
            case 'move':
              room.handleMove(user!.id, message.payload.row, message.payload.col);
              break;

            case 'leave':
              socket.close();
              break;
          }
        } catch (error) {
          fastify.log.error(error);
          socket.send(JSON.stringify({ type: 'error', payload: { message: 'Failed to process message' } }));
        }
      });

      // Gérer la déconnexion
      socket.on('close', (): void => {
        fastify.log.info({ userId: user!.id, username: user!.username, roomId }, 'User left game room');

        gameManager.leaveRoom(roomId, user!.id);

        // Notifier les autres joueurs
        const currentRoom = gameManager.getRoom(roomId);
        if (currentRoom) {
          currentRoom.broadcast({
            type: 'player_left',
            payload: {
              userId: user!.id,
              username: user!.username,
              state: currentRoom.getState(),
            },
          });
        }
      });

      // Gérer les erreurs
      socket.on('error', (error: Error): void => {
        fastify.log.error(error, 'WebSocket error in game room');
        gameManager.leaveRoom(roomId, user!.id);
      });
    }
  );
}
```

### 4.2 Gestion des Déconnexions

```typescript
// Dans GameRoom.ts - Gestion avancée des déconnexions

interface DisconnectionHandler {
  // Timeout avant de considérer le joueur comme parti définitivement
  reconnectTimeout: number; // 30 secondes

  // Pause le jeu ou continue avec un timer
  pauseOnDisconnect: boolean;
}

// Logique de reconnexion
handlePlayerDisconnect(userId: number): void {
  const player = this.players.get(userId);
  if (!player) return;

  // Marquer comme déconnecté mais garder les données
  player.connected = false;

  // Notifier les autres
  this.broadcast({
    type: 'player_disconnected',
    payload: {
      userId,
      username: player.username,
      reconnectDeadline: Date.now() + 30000, // 30 secondes
    },
  });

  // Timer pour abandon automatique
  setTimeout(() => {
    if (!this.players.get(userId)?.connected) {
      this.handlePlayerAbandon(userId);
    }
  }, 30000);
}

handlePlayerReconnect(socket: WebSocket, userId: number): boolean {
  const existingPlayer = this.players.get(userId);
  if (!existingPlayer) return false;

  // Mettre à jour le socket
  existingPlayer.socket = socket;
  existingPlayer.connected = true;

  // Renvoyer l'état complet
  socket.send(JSON.stringify({
    type: 'reconnected',
    payload: {
      state: this.engine?.getState(),
    },
  }));

  // Notifier les autres
  this.broadcast({
    type: 'player_reconnected',
    payload: { userId, username: existingPlayer.username },
  });

  return true;
}

handlePlayerAbandon(userId: number): void {
  if (this.engine) {
    // Marquer la partie comme abandonnée
    const state = this.engine.getState();
    state.status = 'abandoned';

    // Le joueur restant gagne par forfait
    const remainingPlayers = state.players.filter(p => p.userId !== userId);
    if (remainingPlayers.length === 1) {
      state.winner = state.players.findIndex(p => p.userId === remainingPlayers[0].userId);
    }

    this.broadcast({
      type: 'game_end',
      payload: {
        reason: 'abandon',
        state,
      },
    });
  }

  this.players.delete(userId);
}
```

---

## 5. Schéma Base de Données

### 5.1 Nouvelles Tables (à ajouter dans schema.sql)

```sql
-- Table des parties
CREATE TABLE IF NOT EXISTS Games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roomId TEXT UNIQUE NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('1v1', '1v1v1')),
    status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'finished', 'abandoned')),
    winnerId INTEGER REFERENCES Users(id),
    boardState TEXT,  -- JSON du board final
    createdAtMs INTEGER NOT NULL,
    startedAtMs INTEGER,
    endedAtMs INTEGER
);

-- Table des joueurs par partie
CREATE TABLE IF NOT EXISTS GamePlayers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gameId INTEGER NOT NULL REFERENCES Games(id) ON DELETE CASCADE,
    userId INTEGER NOT NULL REFERENCES Users(id),
    symbol TEXT NOT NULL CHECK (symbol IN ('X', 'O', 'Y')),
    joinedAtMs INTEGER NOT NULL,
    UNIQUE(gameId, userId),
    UNIQUE(gameId, symbol)
);

-- Table de l'historique des coups
CREATE TABLE IF NOT EXISTS GameMoves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gameId INTEGER NOT NULL REFERENCES Games(id) ON DELETE CASCADE,
    playerId INTEGER NOT NULL REFERENCES Users(id),
    moveNumber INTEGER NOT NULL,
    row INTEGER NOT NULL,
    col INTEGER NOT NULL,
    timestamp INTEGER NOT NULL,
    UNIQUE(gameId, moveNumber)
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_games_status ON Games(status);
CREATE INDEX IF NOT EXISTS idx_games_created ON Games(createdAtMs DESC);
CREATE INDEX IF NOT EXISTS idx_gameplayers_user ON GamePlayers(userId);
CREATE INDEX IF NOT EXISTS idx_gamemoves_game ON GameMoves(gameId);

-- Table des statistiques joueurs
CREATE TABLE IF NOT EXISTS PlayerStats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER UNIQUE NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    gamesPlayed INTEGER NOT NULL DEFAULT 0,
    gamesWon INTEGER NOT NULL DEFAULT 0,
    gamesLost INTEGER NOT NULL DEFAULT 0,
    gamesDraw INTEGER NOT NULL DEFAULT 0,
    winStreak INTEGER NOT NULL DEFAULT 0,
    bestWinStreak INTEGER NOT NULL DEFAULT 0,
    lastPlayedAtMs INTEGER
);
```

---

## 6. Répartition des Tâches

### Équipe: Yassine, Yavier, BD

---

### 🔵 YASSINE - Backend & Logique de Jeu

**Responsabilité principale**: Moteur de jeu et API REST

#### Tâches:

| Priorité | Tâche | Description | Dépendances |
|----------|-------|-------------|-------------|
| 🔴 P0 | Schéma BDD | Créer les tables Games, GamePlayers, GameMoves, PlayerStats | - |
| 🔴 P0 | GameEngine.ts | Classe abstraite avec interfaces | - |
| 🔴 P0 | TicTacToe2Players.ts | Logique complète 1v1 (grille 3x3) | GameEngine |
| 🟠 P1 | TicTacToe3Players.ts | Logique complète 1v1v1 (grille 4x4) | GameEngine |
| 🟠 P1 | API REST game | Endpoints create, join, history, stats | Schéma BDD |
| 🟡 P2 | Tests unitaires | Tests de la logique de jeu | Engines |
| 🟡 P2 | Persistance parties | Sauvegarder games/moves en BDD | API + GameRoom |

#### Livrables:
- `apps/backend/src/services/game/GameEngine.ts`
- `apps/backend/src/services/game/TicTacToe2Players.ts`
- `apps/backend/src/services/game/TicTacToe3Players.ts`
- `apps/backend/src/db/schema.sql` (modifications)
- `apps/backend/tests/services/game/` (tests)

---

### 🟢 YAVIER - WebSocket & Synchronisation Temps Réel

**Responsabilité principale**: Infrastructure WebSocket et gestion des rooms

#### Tâches:

| Priorité | Tâche | Description | Dépendances |
|----------|-------|-------------|-------------|
| 🔴 P0 | GameRoom.ts | Classe gestion salle (players, broadcast) | - |
| 🔴 P0 | GameManager.ts | Singleton gestionnaire global des rooms | GameRoom |
| 🔴 P0 | Route WebSocket | `/ws/game/:roomId` avec auth | GameManager |
| 🟠 P1 | Gestion déconnexions | Reconnexion 30s, abandon auto | GameRoom |
| 🟠 P1 | Shared types | Schemas Zod pour messages WebSocket | - |
| 🟡 P2 | Heartbeat/Ping | Keep-alive des connexions | Route WS |
| 🟡 P2 | Tests intégration | Tests WebSocket avec clients simulés | Route WS |

#### Livrables:
- `apps/backend/src/services/game/GameRoom.ts`
- `apps/backend/src/services/game/GameManager.ts`
- `apps/backend/src/routes/game.ts`
- `packages/shared-types/src/schemas/game.ts`
- `apps/backend/tests/routes/game.test.ts`

---

### 🟣 BD - Frontend & Rendu Canvas

**Responsabilité principale**: Interface utilisateur et rendu du jeu

#### Tâches:

| Priorité | Tâche | Description | Dépendances |
|----------|-------|-------------|-------------|
| 🔴 P0 | useGame.ts | Hook WebSocket client | Shared types |
| 🔴 P0 | GameCanvas.tsx | Rendu HTML5 Canvas (3x3 et 4x4) | useGame |
| 🔴 P0 | GamePage.tsx | Page de jeu complète | GameCanvas |
| 🟠 P1 | GameLobbyPage.tsx | Lobby avec liste rooms + création | API game |
| 🟠 P1 | Animations | Animations victoire, transitions | GameCanvas |
| 🟡 P2 | Responsive design | Adaptation mobile/tablet | GameCanvas |
| 🟡 P2 | Sound effects | Sons pour coups et victoire | GamePage |
| 🟡 P2 | PlayerStats UI | Page statistiques joueur | API stats |

#### Livrables:
- `apps/frontend/src/hooks/useGame.ts`
- `apps/frontend/src/components/game/GameCanvas.tsx`
- `apps/frontend/src/components/game/GameBoard.tsx`
- `apps/frontend/src/components/game/PlayerList.tsx`
- `apps/frontend/src/pages/GamePage.tsx`
- `apps/frontend/src/pages/GameLobbyPage.tsx`

---

### Planning de Collaboration

```
Semaine 1: Fondations
├── YASSINE: Schéma BDD + GameEngine + TicTacToe2Players
├── YAVIER: GameRoom + GameManager + Route WS basique
└── BD: useGame hook + GameCanvas basique

Semaine 2: Mode 1v1 Complet
├── YASSINE: API REST + Tests logique
├── YAVIER: Déconnexions + Shared types
└── BD: GamePage + GameLobbyPage

Semaine 3: Mode 1v1v1 + Polish
├── YASSINE: TicTacToe3Players + Persistance
├── YAVIER: Tests intégration + Heartbeat
└── BD: Animations + Responsive + Stats UI

Semaine 4: Intégration & Tests
├── TOUS: Tests end-to-end
├── TOUS: Bug fixes
└── TOUS: Documentation
```

---

### Points de Synchronisation

| Jour | Sync | Participants | Objectif |
|------|------|--------------|----------|
| Lun | Daily | Tous | Planning semaine |
| Mer | Tech | Yassine + Yavier | Intégration Engine ↔ WebSocket |
| Ven | Demo | Tous | Review avancement |

---

### Interfaces de Communication

```typescript
// Interface entre YASSINE (Engine) et YAVIER (WebSocket)
// Le GameRoom utilise les engines de Yassine

class GameRoom {
  private engine: GameEngine; // Instance de TicTacToe2Players ou TicTacToe3Players

  handleMove(userId: number, row: number, col: number) {
    const newState = this.engine.makeMove(userId, row, col);
    this.broadcast({ type: 'game_update', payload: { state: newState } });
  }
}
```

```typescript
// Interface entre YAVIER (WebSocket) et BD (Frontend)
// Le useGame hook communique avec les routes de Yavier

// Messages serveur → client
type ServerMessage =
  | { type: 'room_joined'; payload: { roomId: string; playerIndex: number; state: GameState } }
  | { type: 'game_start'; payload: { state: GameState } }
  | { type: 'game_update'; payload: { state: GameState } }
  | { type: 'game_end'; payload: { state: GameState } }
  | { type: 'player_joined'; payload: { userId: number; username: string } }
  | { type: 'player_left'; payload: { userId: number; username: string } }
  | { type: 'error'; payload: { message: string } };

// Messages client → serveur
type ClientMessage =
  | { type: 'move'; payload: { row: number; col: number } }
  | { type: 'leave' };
```

---

## 7. Checklist d'Implémentation

### Client-side Game Rendering
- [ ] Créer le composant `GameCanvas.tsx` avec HTML5 Canvas
- [ ] Implémenter le rendu de grille 3x3 (mode 1v1)
- [ ] Implémenter le rendu de grille 4x4 (mode 1v1v1)
- [ ] Dessiner les symboles X, O, Y avec couleurs distinctes
- [ ] Gérer les clics sur les cellules
- [ ] Animer la ligne gagnante
- [ ] Afficher l'état de la partie (tour, gagnant, etc.)
- [ ] Adapter pour mobile (responsive)

### Game Logic Loop (Client/Server)
- [ ] Créer la classe abstraite `GameEngine`
- [ ] Implémenter `TicTacToe2Players` (validation, makeMove, checkWinner)
- [ ] Implémenter `TicTacToe3Players` (grille 4x4, 3 joueurs)
- [ ] Créer le hook `useGame` pour le client
- [ ] Synchroniser l'état via WebSocket
- [ ] Gérer les tours (rotation des joueurs)
- [ ] Détecter victoire/match nul

### WebSocket Server Implementation
- [ ] Créer la route `/ws/game/:roomId`
- [ ] Implémenter l'authentification JWT
- [ ] Créer `GameRoom` pour gérer les salles
- [ ] Créer `GameManager` singleton
- [ ] Valider les messages entrants avec Zod

### Handle Disconnections gracefully
- [ ] Détecter la déconnexion d'un joueur
- [ ] Notifier les autres joueurs
- [ ] Implémenter le timeout de reconnexion (30s)
- [ ] Gérer l'abandon automatique
- [ ] Permettre la reconnexion avec état restauré

### Real-time state synchronization
- [ ] Broadcaster l'état après chaque coup
- [ ] Synchroniser la liste des joueurs
- [ ] Envoyer les événements game_start/game_end
- [ ] Implémenter le heartbeat/ping-pong
- [ ] Gérer les conflits de timing

---

## Notes Techniques

### Considérations Remote Play (Devices Indépendants)

1. **Latence réseau**:
   - Le serveur est l'autorité sur l'état du jeu
   - Les clients envoient des intentions, le serveur valide

2. **Synchronisation**:
   - Timestamps sur tous les messages
   - Le serveur résout les conflits

3. **Reconnexion**:
   - Stocker l'état complet côté serveur
   - Renvoyer l'état complet à la reconnexion

4. **Sécurité**:
   - Validation côté serveur de tous les coups
   - JWT pour authentifier les connexions WebSocket
   - Rate limiting sur les actions

### Patterns Existants à Réutiliser

Le code du chat (`routes/chat.ts`, `hooks/useChat.ts`) fournit déjà:
- Pattern de connexion WebSocket avec auth cookie
- Broadcast à tous les clients connectés
- Gestion des déconnexions
- Validation Zod des messages

Ces patterns doivent être adaptés pour le jeu avec:
- Rooms séparées (pas de broadcast global)
- État de jeu structuré
- Tour par tour au lieu de messages libres
