import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';
import { beforeAll, afterAll, beforeEach, afterEach, describe, it, expect } from 'vitest';

import { buildTestServer } from '../helpers.js';

describe('Admin Routes', () => {
  let app: FastifyInstance;
  let adminId: number;
  let userId: number;
  let adminToken: string;
  let userToken: string;

  beforeAll(async () => {
    app = await buildTestServer();
  });

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);

    const admin = await app.prisma.users.create({
      data: {
        username: 'adminuser',
        email: 'admin@example.com',
        password: hashedPassword,
        firstname: 'Admin',
        lastname: 'User',
        role: 'admin',
      },
    });
    adminId = admin.id;
    adminToken = app.jwt.sign({ id: adminId, username: 'adminuser', typ: 'access' });

    const user = await app.prisma.users.create({
      data: {
        username: 'regularuser',
        email: 'user@example.com',
        password: hashedPassword,
        firstname: 'Regular',
        lastname: 'User',
        role: 'user',
      },
    });
    userId = user.id;
    userToken = app.jwt.sign({ id: userId, username: 'regularuser', typ: 'access' });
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

  // ─── GET /api/admin/stats/overview ──────────────────────────────────────────

  describe('GET /api/admin/stats/overview', () => {
    it('should return overview stats for admin', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/overview',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data).toMatchObject({
        totalUsers: expect.any(Number),
        totalGames: expect.any(Number),
        finishedGames: expect.any(Number),
        activeGames: expect.any(Number),
        totalMessages: expect.any(Number),
        activeSessions: expect.any(Number),
      });
    });

    it('should return 401 when not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/overview',
      });

      expect(response.statusCode).toBe(401);
    });

    it('should return 403 for non-admin users', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/overview',
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ─── GET /api/admin/stats/games-over-time ───────────────────────────────────

  describe('GET /api/admin/stats/games-over-time', () => {
    it('should return daily game counts for last 30 days by default', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/games-over-time',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(Array.isArray(body.data)).toBe(true);
      expect(body.data).toHaveLength(30);
      expect(body.data[0]).toMatchObject({ date: expect.any(String), count: expect.any(Number) });
    });

    it('should respect the days query parameter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/games-over-time?days=7',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      const body = JSON.parse(response.body);
      expect(body.data).toHaveLength(7);
    });

    it('should return 403 for non-admin', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/games-over-time',
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ─── GET /api/admin/stats/registrations-over-time ───────────────────────────

  describe('GET /api/admin/stats/registrations-over-time', () => {
    it('should return daily registration counts', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/registrations-over-time',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(Array.isArray(body.data)).toBe(true);
      expect(body.data).toHaveLength(30);
    });

    it('should return 403 for non-admin', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/registrations-over-time',
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ─── GET /api/admin/stats/mode-distribution ─────────────────────────────────

  describe('GET /api/admin/stats/mode-distribution', () => {
    it('should return mode distribution (empty when no games)', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/mode-distribution',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(Array.isArray(body.data)).toBe(true);
    });

    it('should return 403 for non-admin', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/mode-distribution',
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ─── GET /api/admin/stats/top-players ───────────────────────────────────────

  describe('GET /api/admin/stats/top-players', () => {
    it('should return empty list when no players have games', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/top-players',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(Array.isArray(body.data)).toBe(true);
    });

    it('should return players sorted by wins when stats exist', async () => {
      await app.prisma.playerStats.create({
        data: { userId, gamesPlayed: 10, gamesWon: 7, gamesLost: 3, gamesDraw: 0 },
      });
      await app.prisma.playerStats.create({
        data: { userId: adminId, gamesPlayed: 5, gamesWon: 2, gamesLost: 3, gamesDraw: 0 },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/top-players',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      const body = JSON.parse(response.body);
      expect(body.data[0].gamesWon).toBeGreaterThanOrEqual(body.data[1].gamesWon);
    });

    it('should return 403 for non-admin', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats/top-players',
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ─── GET /api/admin/games ────────────────────────────────────────────────────

  describe('GET /api/admin/games', () => {
    it('should return paginated games list', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/games',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(Array.isArray(body.data)).toBe(true);
      expect(typeof body.total).toBe('number');
    });

    it('should respect limit and offset parameters', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/games?limit=5&offset=0',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.statusCode).toBe(200);
    });

    it('should return 403 for non-admin', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/games',
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ─── GET /api/admin/users ────────────────────────────────────────────────────

  describe('GET /api/admin/users', () => {
    it('should return paginated users list', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/users',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(Array.isArray(body.data)).toBe(true);
      expect(typeof body.total).toBe('number');
      expect(body.total).toBeGreaterThanOrEqual(2);
    });

    it('should include expected user fields', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/users',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      const body = JSON.parse(response.body);
      const user = body.data.find((u: { username: string }) => u.username === 'regularuser');
      expect(user).toMatchObject({
        username: 'regularuser',
        email: 'user@example.com',
        role: 'user',
        gamesPlayed: 0,
      });
    });

    it('should return 403 for non-admin', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/users',
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ─── PUT /api/admin/users/:userId/role ──────────────────────────────────────

  describe('PUT /api/admin/users/:userId/role', () => {
    const csrfToken = 'test-csrf-token';

    it('should promote a user to admin', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/admin/users/${userId}/role`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'x-csrf-token': csrfToken,
          cookie: `csrfToken=${csrfToken}`,
        },
        payload: { role: 'admin' },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.role).toBe('admin');
    });

    it('should demote an admin to user', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/admin/users/${userId}/role`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'x-csrf-token': csrfToken,
          cookie: `csrfToken=${csrfToken}`,
        },
        payload: { role: 'user' },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.role).toBe('user');
    });

    it('should return 400 when trying to change own role', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/admin/users/${adminId}/role`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'x-csrf-token': csrfToken,
          cookie: `csrfToken=${csrfToken}`,
        },
        payload: { role: 'user' },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 400 for invalid role value', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/admin/users/${userId}/role`,
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'x-csrf-token': csrfToken,
          cookie: `csrfToken=${csrfToken}`,
        },
        payload: { role: 'superadmin' },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 400 for invalid userId', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/admin/users/abc/role',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'x-csrf-token': csrfToken,
          cookie: `csrfToken=${csrfToken}`,
        },
        payload: { role: 'user' },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should return 403 for non-admin', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/admin/users/${adminId}/role`,
        headers: {
          Authorization: `Bearer ${userToken}`,
          'x-csrf-token': csrfToken,
          cookie: `csrfToken=${csrfToken}`,
        },
        payload: { role: 'user' },
      });

      expect(response.statusCode).toBe(403);
    });
  });
});
