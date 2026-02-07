import type { WebSocket } from '@fastify/websocket';
import type { FastifyInstance } from 'fastify';
import { beforeAll, afterAll, beforeEach, afterEach, describe, it, expect, vi } from 'vitest';

import { GameManager } from '../../src/services/game/GameManager.js';
import type { GameMode } from '../../src/services/game/GameRoom.js';
import { buildTestServer } from '../helpers.js';


describe('GameManager', () => {
  let app: FastifyInstance;
  let gameManager: GameManager;
  let mockWebSocket: WebSocket;

  beforeAll(async () => {
    app = await buildTestServer();
    gameManager = GameManager.getInstance();
    gameManager.setDatabase(app.prisma);
  });

  beforeEach(() => {
    // Create mock WebSocket
    mockWebSocket = {
      send: vi.fn(),
      close: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
      readyState: 1, // OPEN
    } as unknown as WebSocket;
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
    await gameManager.shutdown();
    await app.close();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = GameManager.getInstance();
      const instance2 = GameManager.getInstance();

      expect(instance1).toBe(instance2);
    });

    it('should set and get database reference', () => {
      const manager = GameManager.getInstance();
      manager.setDatabase(app.prisma);

      const db = manager.getDatabase();
      expect(db).toBe(app.prisma);
    });
  });

  describe('createRoom', () => {
    it('should create a new room with valid parameters', async () => {
      const timestamp = Date.now();
      const roomName = `Test Room ${timestamp}`;
      const mode: GameMode = '1v1';
      const creatorId = 1;

      const room = await gameManager.createRoom(mode, creatorId, 'public', roomName);

      expect(room).toBeDefined();
      expect(room.mode).toBe(mode);
      expect(room.getRoomName()).toBe(roomName);
      expect(room.getVisibility()).toBe('public');
      expect(room.getPlayerCount()).toBe(0);
      expect(room.maxPlayers).toBe(2);
    });

    it('should create a 1v1v1 room with correct max players', async () => {
      const timestamp = Date.now();
      const roomName = `3Player Room ${timestamp}`;
      const mode: GameMode = '1v1v1';

      const room = await gameManager.createRoom(mode, 1, 'public', roomName);

      expect(room.mode).toBe('1v1v1');
      expect(room.maxPlayers).toBe(3);
    });

    it('should throw error if public room name is already taken', async () => {
      const timestamp = Date.now();
      const roomName = `Duplicate Room ${timestamp}`;

      // Create first room
      await gameManager.createRoom('1v1', 1, 'public', roomName);

      // Try to create duplicate
      await expect(gameManager.createRoom('1v1', 2, 'public', roomName)).rejects.toThrow(
        'Room name already taken'
      );
    });

    it('should allow duplicate room names for private rooms', async () => {
      const timestamp = Date.now();
      const roomName = `Private Room ${timestamp}`;

      const room1 = await gameManager.createRoom('1v1', 1, 'private', roomName);
      const room2 = await gameManager.createRoom('1v1', 2, 'private', roomName);

      expect(room1.getRoomName()).toBe(roomName);
      expect(room2.getRoomName()).toBe(roomName);
      expect(room1).not.toBe(room2);
    });

    it('should persist room to database', async () => {
      const timestamp = Date.now();
      const roomName = `DB Test Room ${timestamp}`;
      const mode: GameMode = '1v1';

      const room = await gameManager.createRoom(mode, 1, 'public', roomName);

      const dbGame = await app.prisma.games.findUnique({
        where: { roomId: room.roomId },
      });

      expect(dbGame).toBeDefined();
      expect(dbGame?.roomName).toBe(roomName);
      expect(dbGame?.mode).toBe(mode);
      expect(dbGame?.status).toBe('waiting');
      expect(dbGame?.visibility).toBe('public');
    });

    it('should generate unique roomId', async () => {
      const timestamp = Date.now();
      const room1 = await gameManager.createRoom('1v1', 1, 'public', `Room1 ${timestamp}`);
      const room2 = await gameManager.createRoom('1v1', 2, 'public', `Room2 ${timestamp}`);

      expect(room1.roomId).not.toBe(room2.roomId);
      expect(room1.roomId).toMatch(/^[A-Z0-9]{8}$/);
      expect(room2.roomId).toMatch(/^[A-Z0-9]{8}$/);
    });
  });

  describe('getRoom and getRoomByName', () => {
    it('should retrieve room by ID', async () => {
      const timestamp = Date.now();
      const roomName = `Get Room ${timestamp}`;
      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);

      const retrieved = gameManager.getRoom(room.roomId);

      expect(retrieved).toBe(room);
    });

    it('should return undefined for non-existent room ID', () => {
      const retrieved = gameManager.getRoom('NONEXIST');

      expect(retrieved).toBeUndefined();
    });

    it('should retrieve room by name', async () => {
      const timestamp = Date.now();
      const roomName = `ByName Room ${timestamp}`;
      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);

      const retrieved = gameManager.getRoomByName(roomName);

      expect(retrieved).toBe(room);
      expect(retrieved?.getRoomName()).toBe(roomName);
    });

    it('should return undefined for non-existent room name', () => {
      const retrieved = gameManager.getRoomByName('NonExistent Room 99999');

      expect(retrieved).toBeUndefined();
    });
  });

  describe('joinRoom', () => {
    it('should add player to existing room', async () => {
      const timestamp = Date.now();
      const roomName = `Join Room ${timestamp}`;

      // Create user for joining
      const user = await app.prisma.users.create({
        data: {
          username: `joinplayer${timestamp}`,
          email: `joinplayer${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Join',
          lastname: 'Player',
        },
      });

      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);

      const result = await gameManager.joinRoom(room.roomId, mockWebSocket, user.id, user.username);

      expect(result).toBe(true);
      expect(room.getPlayerCount()).toBe(1);
    });

    it('should return false for non-existent room', async () => {
      const result = await gameManager.joinRoom('NONEXIST', mockWebSocket, 1, 'player1');

      expect(result).toBe(false);
    });

    it('should prevent joining full room', async () => {
      const timestamp = Date.now();
      const roomName = `Full Room ${timestamp}`;

      // Create users for joining
      const user1 = await app.prisma.users.create({
        data: {
          username: `fullplayer1${timestamp}`,
          email: `fullplayer1${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Full',
          lastname: 'Player1',
        },
      });

      const user2 = await app.prisma.users.create({
        data: {
          username: `fullplayer2${timestamp}`,
          email: `fullplayer2${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Full',
          lastname: 'Player2',
        },
      });

      const user3 = await app.prisma.users.create({
        data: {
          username: `fullplayer3${timestamp}`,
          email: `fullplayer3${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Full',
          lastname: 'Player3',
        },
      });

      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);

      // Create mock WebSockets for 2 players
      const socket1 = { ...mockWebSocket };
      const socket2 = { ...mockWebSocket };
      const socket3 = { ...mockWebSocket };

      // Add 2 players (room is full)
      await gameManager.joinRoom(room.roomId, socket1 as WebSocket, user1.id, user1.username);
      await gameManager.joinRoom(room.roomId, socket2 as WebSocket, user2.id, user2.username);

      // Try to add 3rd player to 1v1 room
      const result = await gameManager.joinRoom(
        room.roomId,
        socket3 as WebSocket,
        user3.id,
        user3.username
      );

      expect(result).toBe(false);
      expect(room.getPlayerCount()).toBe(2);
    });
  });

  describe('leaveRoom', () => {
    it('should remove player from room', async () => {
      const timestamp = Date.now();
      const roomName = `Leave Room ${timestamp}`;

      // Create user for joining
      const user = await app.prisma.users.create({
        data: {
          username: `leaveplayer${timestamp}`,
          email: `leaveplayer${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Leave',
          lastname: 'Player',
        },
      });

      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);

      await gameManager.joinRoom(room.roomId, mockWebSocket, user.id, user.username);
      expect(room.getPlayerCount()).toBe(1);

      await gameManager.leaveRoom(room.roomId, user.id);
      expect(room.getPlayerCount()).toBe(0);
    });

    it('should delete room when last player leaves', async () => {
      const timestamp = Date.now();
      const roomName = `Empty Room ${timestamp}`;

      // Create user for joining
      const user = await app.prisma.users.create({
        data: {
          username: `emptyplayer${timestamp}`,
          email: `emptyplayer${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Empty',
          lastname: 'Player',
        },
      });

      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);
      const roomId = room.roomId;

      await gameManager.joinRoom(roomId, mockWebSocket, user.id, user.username);
      await gameManager.leaveRoom(roomId, user.id);

      const retrieved = gameManager.getRoom(roomId);
      expect(retrieved).toBeUndefined();
    });

    it('should mark game as abandoned in DB when room deleted', async () => {
      const timestamp = Date.now();
      const roomName = `Abandon Room ${timestamp}`;

      // Create user for joining
      const user = await app.prisma.users.create({
        data: {
          username: `abandonplayer${timestamp}`,
          email: `abandonplayer${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Abandon',
          lastname: 'Player',
        },
      });

      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);
      const roomId = room.roomId;

      await gameManager.joinRoom(roomId, mockWebSocket, user.id, user.username);
      await gameManager.leaveRoom(roomId, user.id);

      const dbGame = await app.prisma.games.findUnique({
        where: { roomId },
      });

      expect(dbGame?.status).toBe('abandoned');
    });

    it('should not throw error for non-existent room', async () => {
      await expect(gameManager.leaveRoom('NONEXIST', 1)).resolves.not.toThrow();
    });
  });

  describe('getAvailableRooms', () => {
    it('should return empty array when no rooms exist', () => {
      const rooms = gameManager.getAvailableRooms();

      expect(Array.isArray(rooms)).toBe(true);
    });

    it('should return only waiting rooms', async () => {
      const timestamp = Date.now();
      const room = await gameManager.createRoom('1v1', 1, 'public', `Available Room ${timestamp}`);

      const availableRooms = gameManager.getAvailableRooms();

      const ourRoom = availableRooms.find((r) => r.roomId === room.roomId);
      expect(ourRoom).toBeDefined();
      expect(ourRoom?.roomName).toContain('Available Room');
    });

    it('should include correct room properties', async () => {
      const timestamp = Date.now();
      const roomName = `Props Room ${timestamp}`;
      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);

      const availableRooms = gameManager.getAvailableRooms();
      const ourRoom = availableRooms.find((r) => r.roomId === room.roomId);

      expect(ourRoom).toMatchObject({
        roomId: room.roomId,
        mode: '1v1',
        players: 0,
        maxPlayers: 2,
        visibility: 'public',
        roomName: roomName,
      });
    });

    it('should filter rooms by mode when specified', async () => {
      const timestamp = Date.now();
      const room1v1 = await gameManager.createRoom('1v1', 1, 'public', `1v1 Room ${timestamp}`);
      const room1v1v1 = await gameManager.createRoom(
        '1v1v1',
        2,
        'public',
        `1v1v1 Room ${timestamp}`
      );

      const filteredRooms = gameManager.getAvailableRooms('1v1');

      const has1v1 = filteredRooms.some((r) => r.roomId === room1v1.roomId);
      const has1v1v1 = filteredRooms.some((r) => r.roomId === room1v1v1.roomId);

      expect(has1v1).toBe(true);
      expect(has1v1v1).toBe(false);
    });

    it('should show current player count', async () => {
      const timestamp = Date.now();
      const roomName = `Count Room ${timestamp}`;

      // Create user for joining
      const user = await app.prisma.users.create({
        data: {
          username: `countplayer${timestamp}`,
          email: `countplayer${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Count',
          lastname: 'Player',
        },
      });

      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);

      await gameManager.joinRoom(room.roomId, mockWebSocket, user.id, user.username);

      const availableRooms = gameManager.getAvailableRooms();
      const ourRoom = availableRooms.find((r) => r.roomId === room.roomId);

      expect(ourRoom?.players).toBe(1);
    });
  });

  describe('canPlayerReconnect', () => {
    it('should return roomId if player can reconnect to waiting game', async () => {
      const timestamp = Date.now();
      const roomName = `Reconnect Room ${timestamp}`;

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

      // Create room
      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);

      // Add player to room (creates DB record)
      await gameManager.joinRoom(room.roomId, mockWebSocket, user.id, user.username);

      // Check if player can reconnect
      const reconnectRoomId = await gameManager.canPlayerReconnect(roomName, user.id);

      expect(reconnectRoomId).toBe(room.roomId);
    });

    it('should return null if player not in game', async () => {
      const timestamp = Date.now();
      const roomName = `NoPlayer Room ${timestamp}`;

      await gameManager.createRoom('1v1', 1, 'public', roomName);

      const reconnectRoomId = await gameManager.canPlayerReconnect(roomName, 999);

      expect(reconnectRoomId).toBeNull();
    });

    it('should return null if room not found', async () => {
      const reconnectRoomId = await gameManager.canPlayerReconnect('NonExistent Room', 1);

      expect(reconnectRoomId).toBeNull();
    });

    it('should return null if database not set', async () => {
      const manager = GameManager.getInstance();
      const originalDb = manager.getDatabase();

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      manager.setDatabase(null as any);

      const reconnectRoomId = await manager.canPlayerReconnect('Test Room', 1);

      expect(reconnectRoomId).toBeNull();

      // Restore DB
      if (originalDb) manager.setDatabase(originalDb);
    });

    it('should return null if game is finished', async () => {
      const timestamp = Date.now();
      const roomName = `Finished Room ${timestamp}`;

      // Create user
      const user = await app.prisma.users.create({
        data: {
          username: `finisheduser${timestamp}`,
          email: `finished${timestamp}@test.com`,
          password: 'hashedpass',
          firstname: 'Test',
          lastname: 'User',
        },
      });

      // Create room
      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);
      await gameManager.joinRoom(room.roomId, mockWebSocket, user.id, user.username);

      // Mark game as finished in DB
      await app.prisma.games.update({
        where: { roomId: room.roomId },
        data: { status: 'finished' },
      });

      const reconnectRoomId = await gameManager.canPlayerReconnect(roomName, user.id);

      expect(reconnectRoomId).toBeNull();
    });
  });

  describe('deleteRoom', () => {
    it('should remove room from internal map', async () => {
      const timestamp = Date.now();
      const roomName = `Delete Room ${timestamp}`;
      const room = await gameManager.createRoom('1v1', 1, 'public', roomName);
      const roomId = room.roomId;

      gameManager.deleteRoom(roomId);

      const retrieved = gameManager.getRoom(roomId);
      expect(retrieved).toBeUndefined();
    });

    it('should not throw if room does not exist', () => {
      expect(() => gameManager.deleteRoom('NONEXIST')).not.toThrow();
    });
  });

  describe('shutdown', () => {
    it('should mark all active games as abandoned', async () => {
      const timestamp = Date.now();
      const room1 = await gameManager.createRoom('1v1', 1, 'public', `Shutdown1 ${timestamp}`);
      const room2 = await gameManager.createRoom('1v1', 2, 'public', `Shutdown2 ${timestamp}`);

      await gameManager.shutdown();

      const game1 = await app.prisma.games.findUnique({ where: { roomId: room1.roomId } });
      const game2 = await app.prisma.games.findUnique({ where: { roomId: room2.roomId } });

      expect(game1?.status).toBe('abandoned');
      expect(game2?.status).toBe('abandoned');
    });

    it('should clear all rooms from memory', async () => {
      const timestamp = Date.now();
      const room = await gameManager.createRoom('1v1', 1, 'public', `Clear ${timestamp}`);
      const roomId = room.roomId;

      await gameManager.shutdown();

      const retrieved = gameManager.getRoom(roomId);
      expect(retrieved).toBeUndefined();
    });

    it('should not throw if no rooms exist', async () => {
      await expect(gameManager.shutdown()).resolves.not.toThrow();
    });
  });
});
