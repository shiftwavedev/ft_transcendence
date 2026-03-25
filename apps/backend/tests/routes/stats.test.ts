import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';
import { beforeAll, afterAll, beforeEach, afterEach, describe, it, expect } from 'vitest';

import { buildTestServer } from '../helpers.js';

describe('Stats Routes', () => {
  let app: FastifyInstance;
  let userId: number;
  let userId2: number;
  let token: string;

  beforeAll(async () => {
    app = await buildTestServer();
  });

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);

    const user = await app.prisma.users.create({
      data: {
        username: 'testuser',
        email: 'test@example.com',
        password: hashedPassword,
        firstname: 'Test',
        lastname: 'User',
      },
    });
    userId = user.id;
    token = app.jwt.sign({ id: userId, username: 'testuser', typ: 'access' });

    const user2 = await app.prisma.users.create({
      data: {
        username: 'testuser2',
        email: 'test2@example.com',
        password: hashedPassword,
        firstname: 'Test',
        lastname: 'Two',
      },
    });
    userId2 = user2.id;
  });

  afterEach(async () => {
    await app.prisma.gameMoves.deleteMany({});
    await app.prisma.gamePlayers.deleteMany({});
    await app.prisma.playerStats.deleteMany({});
    await app.prisma.games.deleteMany({});
    await app.prisma.friendships.deleteMany({});
    await app.prisma.loginAttempts.deleteMany({});
    await app.prisma.userConsents.deleteMany({});
    await app.prisma.refreshSessions.deleteMany({});
    await app.prisma.users.deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── GET /api/stats/me ──────────────────────────────────────────────────────

  describe('GET /api/stats/me', () => {
    it('should return stats for authenticated user (creates row if missing)', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/me',
        headers: { Authorization: `Bearer ${token}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.statusCode).toBe(200);
      expect(body.data).toMatchObject({
        gamesPlayed: 0,
        gamesWon: 0,
        gamesLost: 0,
        gamesDraw: 0,
        winRate: 0,
      });
    });

    it('should return 401 when not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/me',
      });

      expect(response.statusCode).toBe(401);
    });

    it('should include winRate based on actual stats', async () => {
      await app.prisma.playerStats.create({
        data: { userId, gamesPlayed: 10, gamesWon: 6, gamesLost: 3, gamesDraw: 1 },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/me',
        headers: { Authorization: `Bearer ${token}` },
      });

      const body = JSON.parse(response.body);
      expect(body.data.gamesPlayed).toBe(10);
      expect(body.data.gamesWon).toBe(6);
      expect(body.data.winRate).toBe(60);
    });
  });

  // ─── GET /api/stats/user/:userId ────────────────────────────────────────────

  describe('GET /api/stats/user/:userId', () => {
    it('should return stats for a valid user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/stats/user/${userId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.gamesPlayed).toBeDefined();
    });

    it('should return 400 for invalid userId', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/user/abc',
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 404 for non-existent user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/user/99999',
      });

      expect(response.statusCode).toBe(404);
    });
  });

  // ─── GET /api/stats/history/me ──────────────────────────────────────────────

  describe('GET /api/stats/history/me', () => {
    it('should return empty history for new user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/history/me',
        headers: { Authorization: `Bearer ${token}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.history).toEqual([]);
    });

    it('should return 401 when not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/history/me',
      });

      expect(response.statusCode).toBe(401);
    });

    it('should respect the limit query parameter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/history/me?limit=5',
        headers: { Authorization: `Bearer ${token}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(Array.isArray(body.data.history)).toBe(true);
    });
  });

  // ─── GET /api/stats/history/user/:userId ────────────────────────────────────

  describe('GET /api/stats/history/user/:userId', () => {
    it('should return history for a valid user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/stats/history/user/${userId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(Array.isArray(body.data.history)).toBe(true);
    });

    it('should return 400 for invalid userId', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/history/user/abc',
      });

      expect(response.statusCode).toBe(400);
    });
  });

  // ─── GET /api/stats/friends ─────────────────────────────────────────────────

  describe('GET /api/stats/friends', () => {
    it('should return 401 when not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/friends',
      });

      expect(response.statusCode).toBe(401);
    });

    it('should return only self when user has no friends', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/friends',
        headers: { Authorization: `Bearer ${token}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].username).toBe('testuser');
    });

    it('should include accepted friends in leaderboard', async () => {
      await app.prisma.friendships.create({
        data: {
          requesterId: userId,
          addresseeId: userId2,
          status: 'accepted',
          createdAtMs: Date.now(),
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/friends',
        headers: { Authorization: `Bearer ${token}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data).toHaveLength(2);
      const usernames = body.data.map((e: { username: string }) => e.username);
      expect(usernames).toContain('testuser');
      expect(usernames).toContain('testuser2');
    });

    it('should not include pending friend requests', async () => {
      await app.prisma.friendships.create({
        data: {
          requesterId: userId,
          addresseeId: userId2,
          status: 'pending',
          createdAtMs: Date.now(),
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/friends',
        headers: { Authorization: `Bearer ${token}` },
      });

      const body = JSON.parse(response.body);
      expect(body.data).toHaveLength(1);
    });

    it('should sort by winRate descending', async () => {
      await app.prisma.friendships.create({
        data: {
          requesterId: userId,
          addresseeId: userId2,
          status: 'accepted',
          createdAtMs: Date.now(),
        },
      });
      await app.prisma.playerStats.create({
        data: { userId, gamesPlayed: 10, gamesWon: 3, gamesLost: 7, gamesDraw: 0 },
      });
      await app.prisma.playerStats.create({
        data: { userId: userId2, gamesPlayed: 10, gamesWon: 8, gamesLost: 2, gamesDraw: 0 },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/stats/friends',
        headers: { Authorization: `Bearer ${token}` },
      });

      const body = JSON.parse(response.body);
      expect(body.data[0].username).toBe('testuser2');
      expect(body.data[0].winRate).toBeGreaterThan(body.data[1].winRate);
    });
  });
});
