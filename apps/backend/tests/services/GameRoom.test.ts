import type { WebSocket } from '@fastify/websocket';
import type { FastifyInstance } from 'fastify';
import { beforeAll, afterAll, afterEach, describe, it, expect, vi } from 'vitest';

import { GameRoom } from '../../src/services/game/GameRoom.js';
import { buildTestServer } from '../helpers.js';

describe('GameRoom', () => {
  let app: FastifyInstance;
  let mockWebSocket: WebSocket;

  beforeAll(async () => {
    app = await buildTestServer();
  });

  afterEach(async () => {
    // Clean up database in dependency order
    await app.prisma.gameMoves.deleteMany({});
    await app.prisma.gamePlayers.deleteMany({});
    await app.prisma.games.deleteMany({});
    await app.prisma.messages.deleteMany({});
    await app.prisma.friendships.deleteMany({});
    await app.prisma.loginAttempts.deleteMany({});
    await app.prisma.userConsents.deleteMany({});
    await app.prisma.refreshSessions.deleteMany({});
    await app.prisma.users.deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  function createMockWebSocket(): WebSocket {
    return {
      send: vi.fn(),
      close: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
      readyState: 1, // OPEN
    } as unknown as WebSocket;
  }

  describe('Constructor and Getters', () => {
    it('should initialize 1v1 room with correct properties', () => {
      const room = new GameRoom('ROOM123', '1v1', 1, 'public', 'Test Room');

      expect(room.roomId).toBe('ROOM123');
      expect(room.mode).toBe('1v1');
      expect(room.maxPlayers).toBe(2);
      expect(room.getCreatorId()).toBe(1);
      expect(room.getVisibility()).toBe('public');
      expect(room.getRoomName()).toBe('Test Room');
      expect(room.getPlayerCount()).toBe(0);
    });

    it('should initialize 1v1v1 room with correct max players', () => {
      const room = new GameRoom('ROOM456', '1v1v1', 1, 'private', '3P Room');

      expect(room.mode).toBe('1v1v1');
      expect(room.maxPlayers).toBe(3);
    });

    it('should initialize with private visibility', () => {
      const room = new GameRoom('ROOM789', '1v1', 1, 'private', 'Private Room');

      expect(room.getVisibility()).toBe('private');
    });
  });

  describe('addPlayer', () => {
    it('should add player to empty room', async () => {
      const timestamp = Date.now();
      const room = new GameRoom('ROOM001', '1v1', 1, 'public', `Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: 'ROOM001',
          roomName: `Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create user
      const user = await app.prisma.users.create({
        data: {
          username: `player${timestamp}`,
          email: `player${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Test',
          lastname: 'User',
        },
      });

      mockWebSocket = createMockWebSocket();
      const result = await room.addPlayer(mockWebSocket, user.id, user.username);

      expect(result).toBe(true);
      expect(room.getPlayerCount()).toBe(1);
    });

    it('should add second player and start game', async () => {
      const timestamp = Date.now();
      const roomId = `ROOM${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create users
      const user1 = await app.prisma.users.create({
        data: {
          username: `player1${timestamp}`,
          email: `player1${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Player',
          lastname: 'One',
        },
      });

      const user2 = await app.prisma.users.create({
        data: {
          username: `player2${timestamp}`,
          email: `player2${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Player',
          lastname: 'Two',
        },
      });

      const socket1 = createMockWebSocket();
      const socket2 = createMockWebSocket();

      await room.addPlayer(socket1, user1.id, user1.username);
      await room.addPlayer(socket2, user2.id, user2.username);

      expect(room.getPlayerCount()).toBe(2);
      expect(room.isWaitingForPlayers()).toBe(false);

      // Give time for async game start
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Check DB status updated to playing
      const game = await app.prisma.games.findUnique({
        where: { roomId },
      });
      expect(game?.status).toBe('playing');
    });

    it('should prevent adding more players than max', async () => {
      const timestamp = Date.now();
      const roomId = `FULL${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `Full Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `Full Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create users
      const user1 = await app.prisma.users.create({
        data: {
          username: `full1${timestamp}`,
          email: `full1${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Full',
          lastname: 'One',
        },
      });

      const user2 = await app.prisma.users.create({
        data: {
          username: `full2${timestamp}`,
          email: `full2${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Full',
          lastname: 'Two',
        },
      });

      const user3 = await app.prisma.users.create({
        data: {
          username: `full3${timestamp}`,
          email: `full3${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Full',
          lastname: 'Three',
        },
      });

      const socket1 = createMockWebSocket();
      const socket2 = createMockWebSocket();
      const socket3 = createMockWebSocket();

      await room.addPlayer(socket1, user1.id, user1.username);
      await room.addPlayer(socket2, user2.id, user2.username);

      const result = await room.addPlayer(socket3, user3.id, user3.username);

      expect(result).toBe(false);
      expect(room.getPlayerCount()).toBe(2);
    });

    it('should prevent adding same player twice', async () => {
      const timestamp = Date.now();
      const roomId = `DUP${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `Dup Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `Dup Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create user
      const user = await app.prisma.users.create({
        data: {
          username: `dup${timestamp}`,
          email: `dup${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Dup',
          lastname: 'User',
        },
      });

      const socket1 = createMockWebSocket();
      const socket2 = createMockWebSocket();

      await room.addPlayer(socket1, user.id, user.username);
      const result = await room.addPlayer(socket2, user.id, user.username);

      expect(result).toBe(false);
      expect(room.getPlayerCount()).toBe(1);
    });

    it('should assign correct symbols to players in DB', async () => {
      const timestamp = Date.now();
      const roomId = `SYM${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `Sym Room ${timestamp}`, app.prisma);

      // Create game in DB
      const game = await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `Sym Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create users
      const user1 = await app.prisma.users.create({
        data: {
          username: `sym1${timestamp}`,
          email: `sym1${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Sym',
          lastname: 'One',
        },
      });

      const user2 = await app.prisma.users.create({
        data: {
          username: `sym2${timestamp}`,
          email: `sym2${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Sym',
          lastname: 'Two',
        },
      });

      const socket1 = createMockWebSocket();
      const socket2 = createMockWebSocket();

      await room.addPlayer(socket1, user1.id, user1.username);
      await room.addPlayer(socket2, user2.id, user2.username);

      const gamePlayers = await app.prisma.gamePlayers.findMany({
        where: { gameId: game.id },
        orderBy: { joinedAtMs: 'asc' },
      });

      expect(gamePlayers).toHaveLength(2);
      expect(gamePlayers[0]?.symbol).toBe('X');
      expect(gamePlayers[1]?.symbol).toBe('O');
    });

    it('should work without Prisma instance', async () => {
      const room = new GameRoom('NODB', '1v1', 1, 'public', 'No DB Room', null);

      mockWebSocket = createMockWebSocket();
      const result = await room.addPlayer(mockWebSocket, 1, 'testuser');

      expect(result).toBe(true);
      expect(room.getPlayerCount()).toBe(1);
    });
  });

  describe('removePlayer', () => {
    it('should remove player from room', async () => {
      const timestamp = Date.now();
      const roomId = `REM${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `Rem Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `Rem Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create user
      const user = await app.prisma.users.create({
        data: {
          username: `rem${timestamp}`,
          email: `rem${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Rem',
          lastname: 'User',
        },
      });

      mockWebSocket = createMockWebSocket();
      await room.addPlayer(mockWebSocket, user.id, user.username);
      expect(room.getPlayerCount()).toBe(1);

      room.removePlayer(user.id);
      expect(room.getPlayerCount()).toBe(0);
    });

    it('should not throw when removing non-existent player', () => {
      const room = new GameRoom('ROOM999', '1v1', 1, 'public', 'Test Room');

      expect(() => room.removePlayer(999)).not.toThrow();
    });
  });

  describe('getState', () => {
    it('should return null when game not started', () => {
      const room = new GameRoom('STATE1', '1v1', 1, 'public', 'State Room');

      const state = room.getState();
      expect(state).toBeNull();
    });

    it('should return game state after game starts', async () => {
      const timestamp = Date.now();
      const roomId = `STATE${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `State Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `State Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create users
      const user1 = await app.prisma.users.create({
        data: {
          username: `state1${timestamp}`,
          email: `state1${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'State',
          lastname: 'One',
        },
      });

      const user2 = await app.prisma.users.create({
        data: {
          username: `state2${timestamp}`,
          email: `state2${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'State',
          lastname: 'Two',
        },
      });

      const socket1 = createMockWebSocket();
      const socket2 = createMockWebSocket();

      await room.addPlayer(socket1, user1.id, user1.username);
      await room.addPlayer(socket2, user2.id, user2.username);

      // Wait for game to start
      await new Promise((resolve) => setTimeout(resolve, 50));

      const state = room.getState();
      expect(state).not.toBeNull();
      expect(state?.players).toHaveLength(2);
      expect(state?.board).toBeDefined();
    });
  });

  describe('isWaitingForPlayers', () => {
    it('should return true when room has space', () => {
      const room = new GameRoom('WAIT1', '1v1', 1, 'public', 'Wait Room');

      expect(room.isWaitingForPlayers()).toBe(true);
    });

    it('should return false when room is full', async () => {
      const timestamp = Date.now();
      const roomId = `WAIT${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `Wait Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `Wait Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create users
      const user1 = await app.prisma.users.create({
        data: {
          username: `wait1${timestamp}`,
          email: `wait1${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Wait',
          lastname: 'One',
        },
      });

      const user2 = await app.prisma.users.create({
        data: {
          username: `wait2${timestamp}`,
          email: `wait2${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Wait',
          lastname: 'Two',
        },
      });

      const socket1 = createMockWebSocket();
      const socket2 = createMockWebSocket();

      await room.addPlayer(socket1, user1.id, user1.username);
      await room.addPlayer(socket2, user2.id, user2.username);

      expect(room.isWaitingForPlayers()).toBe(false);
    });
  });

  describe('broadcast', () => {
    it('should broadcast message to all players', async () => {
      const timestamp = Date.now();
      const roomId = `BROAD${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `Broad Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `Broad Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create users
      const user1 = await app.prisma.users.create({
        data: {
          username: `broad1${timestamp}`,
          email: `broad1${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Broad',
          lastname: 'One',
        },
      });

      const user2 = await app.prisma.users.create({
        data: {
          username: `broad2${timestamp}`,
          email: `broad2${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Broad',
          lastname: 'Two',
        },
      });

      const socket1 = createMockWebSocket();
      const socket2 = createMockWebSocket();

      await room.addPlayer(socket1, user1.id, user1.username);
      await room.addPlayer(socket2, user2.id, user2.username);

      const message = { type: 'test', payload: 'hello' };
      room.broadcast(message);

      expect(socket1.send).toHaveBeenCalledWith(JSON.stringify(message));
      expect(socket2.send).toHaveBeenCalledWith(JSON.stringify(message));
    });
  });

  describe('closeAllConnections', () => {
    it('should close all WebSocket connections', async () => {
      const timestamp = Date.now();
      const roomId = `CLOSE${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `Close Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `Close Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create user
      const user = await app.prisma.users.create({
        data: {
          username: `close${timestamp}`,
          email: `close${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Close',
          lastname: 'User',
        },
      });

      mockWebSocket = createMockWebSocket();
      await room.addPlayer(mockWebSocket, user.id, user.username);

      room.closeAllConnections();

      expect(mockWebSocket.send).toHaveBeenCalledWith(expect.stringContaining('server_shutdown'));
      expect(mockWebSocket.close).toHaveBeenCalled();
    });
  });

  describe('handleMove', () => {
    it('should reject move when game not started', async () => {
      const room = new GameRoom('MOVE1', '1v1', 1, 'public', 'Move Room');

      await room.handleMove(1, 0, 0);

      // Should not throw, just silently return
      expect(room.getState()).toBeNull();
    });

    it('should reject invalid coordinates', async () => {
      const timestamp = Date.now();
      const roomId = `MOVE${timestamp}`;
      const room = new GameRoom(roomId, '1v1', 1, 'public', `Move Room ${timestamp}`, app.prisma);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `Move Room ${timestamp}`,
          mode: '1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create users and start game
      const user1 = await app.prisma.users.create({
        data: {
          username: `move1${timestamp}`,
          email: `move1${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Move',
          lastname: 'One',
        },
      });

      const user2 = await app.prisma.users.create({
        data: {
          username: `move2${timestamp}`,
          email: `move2${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Move',
          lastname: 'Two',
        },
      });

      const socket1 = createMockWebSocket();
      const socket2 = createMockWebSocket();

      await room.addPlayer(socket1, user1.id, user1.username);
      await room.addPlayer(socket2, user2.id, user2.username);

      // Wait for game to start
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Try invalid coordinates
      await room.handleMove(user1.id, -1, 0);
      await room.handleMove(user1.id, 0, 5);

      expect(socket1.send).toHaveBeenCalledWith(expect.stringContaining('Invalid coordinates'));
    });
  });

  describe('1v1v1 Mode', () => {
    it('should handle 3-player room correctly', async () => {
      const timestamp = Date.now();
      const roomId = `3P${timestamp}`;
      const room = new GameRoom(roomId, '1v1v1', 1, 'public', `3P Room ${timestamp}`, app.prisma);

      expect(room.mode).toBe('1v1v1');
      expect(room.maxPlayers).toBe(3);

      // Create game in DB
      await app.prisma.games.create({
        data: {
          roomId: roomId,
          roomName: `3P Room ${timestamp}`,
          mode: '1v1v1',
          visibility: 'public',
          status: 'waiting',
          createdAtMs: timestamp,
        },
      });

      // Create 3 users
      const user1 = await app.prisma.users.create({
        data: {
          username: `3p1${timestamp}`,
          email: `3p1${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: '3P',
          lastname: 'One',
        },
      });

      const user2 = await app.prisma.users.create({
        data: {
          username: `3p2${timestamp}`,
          email: `3p2${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: '3P',
          lastname: 'Two',
        },
      });

      const user3 = await app.prisma.users.create({
        data: {
          username: `3p3${timestamp}`,
          email: `3p3${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: '3P',
          lastname: 'Three',
        },
      });

      const socket1 = createMockWebSocket();
      const socket2 = createMockWebSocket();
      const socket3 = createMockWebSocket();

      await room.addPlayer(socket1, user1.id, user1.username);
      await room.addPlayer(socket2, user2.id, user2.username);
      await room.addPlayer(socket3, user3.id, user3.username);

      expect(room.getPlayerCount()).toBe(3);
      expect(room.isWaitingForPlayers()).toBe(false);
    });
  });
});
