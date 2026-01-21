import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';

import { buildTestServer } from '../helpers.js';

describe('Profile Routes', () => {
  let app: FastifyInstance;
  let authToken: string;
  let userId: number;

  beforeAll(async () => {
    app = await buildTestServer();
  });

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);
    const userResult = app.betterSqlite3
      .prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email, avatar) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run('John', 'Doe', 'testuser', hashedPassword, 'test@example.com', null);
    userId = Number(userResult.lastInsertRowid);

    const payload = {
      id: userId,
      username: 'testuser',
      typ: 'access' as const,
    };
    authToken = app.jwt.sign(payload);
  });

  afterEach(() => {
    app.betterSqlite3.prepare('DELETE FROM RefreshSessions').run();
    app.betterSqlite3.prepare('DELETE FROM UserConsents').run();
    app.betterSqlite3.prepare('DELETE FROM Users').run();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('DELETE /api/delete-account', () => {
    beforeEach(() => {
      const now = Date.now();
      app.betterSqlite3
        .prepare(
          'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, revokedAtMs) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .run(userId, 'jti1', 'hash1', now + 10000, now, null);
      app.betterSqlite3
        .prepare('INSERT INTO UserConsents (userId, consentGiven, consentDate) VALUES (?, ?, ?)')
        .run(userId, 1, now);
    });

    it('should delete UserConsents, RefreshSessions, and Users in cascade', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/delete-account',
        payload: {
          password: 'Test123!@#Password',
        },
        headers: {
          cookie: `authToken=${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken: authToken,
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(200);

      const user = app.betterSqlite3.prepare('SELECT * FROM Users WHERE id = ?').get(userId);
      expect(user).toBeUndefined();

      const sessions = app.betterSqlite3
        .prepare('SELECT * FROM RefreshSessions WHERE userId = ?')
        .all(userId);
      expect(sessions).toHaveLength(0);

      const consents = app.betterSqlite3
        .prepare('SELECT * FROM UserConsents WHERE userId = ?')
        .all(userId);
      expect(consents).toHaveLength(0);
    });

    it('should clear cookies after account deletion', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/delete-account',
        payload: {
          password: 'Test123!@#Password',
        },
        headers: {
          cookie: `authToken=${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken: authToken,
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(200);
      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const cookiesArray = Array.isArray(cookies) ? cookies : cookies ? [cookies] : [];
      expect(cookiesArray.some((c: string) => c.includes('authToken=;'))).toBe(true);
      expect(cookiesArray.some((c: string) => c.includes('refreshToken=;'))).toBe(true);
      expect(cookiesArray.some((c: string) => c.includes('csrfToken=;'))).toBe(true);
    });

    it('should return 400 if password is incorrect', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/delete-account',
        payload: {
          password: 'WrongPassword123!',
        },
        headers: {
          cookie: `authToken=${authToken}`,
          'x-csrf-token': 'test-token',
        },
        cookies: {
          authToken: authToken,
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Password is incorrect');

      const user = app.betterSqlite3.prepare('SELECT * FROM Users WHERE id = ?').get(userId);
      expect(user).toBeDefined();
    });
  });

  describe('GET /api/sessions', () => {
    beforeEach(() => {
      const now = Date.now();
      app.betterSqlite3
        .prepare(
          'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, revokedAtMs, userAgent) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(userId, 'jti1', 'hash1', now + 10000, now - 5000, null, 'Mozilla/5.0 Test Browser');
      app.betterSqlite3
        .prepare(
          'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, revokedAtMs, userAgent) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(userId, 'jti2', 'hash2', now + 10000, now - 3000, null, null);
    });

    it('should return userAgent for each session', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/sessions',
        headers: {
          cookie: `authToken=${authToken}`,
          authorization: `Bearer ${authToken}`,
        },
        cookies: {
          authToken: authToken,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data?.sessions).toBeDefined();
      expect(body.data?.sessions.length).toBeGreaterThan(0);

      const sessionWithUserAgent = body.data?.sessions.find(
        (s: { userAgent?: string | null }) => s.userAgent === 'Mozilla/5.0 Test Browser'
      );
      expect(sessionWithUserAgent).toBeDefined();
      expect(sessionWithUserAgent?.userAgent).toBe('Mozilla/5.0 Test Browser');
    });

    it('should handle sessions without userAgent (null)', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/sessions',
        headers: {
          cookie: `authToken=${authToken}`,
          authorization: `Bearer ${authToken}`,
        },
        cookies: {
          authToken: authToken,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      const sessionWithoutUserAgent = body.data?.sessions.find(
        (s: { userAgent?: string | null }) => s.userAgent === null || s.userAgent === undefined
      );
      expect(sessionWithoutUserAgent).toBeDefined();
      expect(sessionWithoutUserAgent?.userAgent).toBeNull();
    });
  });
});
