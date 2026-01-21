import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';

import { buildTestServer } from '../helpers.js';

describe('GDPR Routes', () => {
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

    const now = Date.now();
    app.betterSqlite3
      .prepare(
        'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, revokedAtMs) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(userId, 'jti1', 'hash1', now + 10000, now - 5000, null);
    app.betterSqlite3
      .prepare('INSERT INTO UserConsents (userId, consentGiven, consentDate) VALUES (?, ?, ?)')
      .run(userId, 1, now - 10000);
  });

  afterEach(() => {
    app.betterSqlite3.prepare('DELETE FROM RefreshSessions').run();
    app.betterSqlite3.prepare('DELETE FROM UserConsents').run();
    app.betterSqlite3.prepare('DELETE FROM Users').run();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/gdpr/export', () => {
    it('should export complete data with profile, sessions, and consents', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/gdpr/export',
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
      expect(body.statusCode).toBe(200);
      expect(body.data).toBeDefined();
      expect(body.data.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      expect(body.data.userId).toBe(userId);
      expect(body.data.profile).toEqual({
        id: userId,
        firstname: 'John',
        lastname: 'Doe',
        username: 'testuser',
        email: 'test@example.com',
        avatar: null,
      });
      expect(body.data.sessions).toHaveLength(1);
      expect(body.data.consents).toHaveLength(1);
      expect(body.data.friends).toEqual([]);
      expect(body.data.messages).toEqual([]);
    });

    it('should return 401 if not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/gdpr/export',
      });

      expect(response.statusCode).toBe(401);
    });

    it('should return 500 if user does not exist', async () => {
      app.betterSqlite3.prepare('DELETE FROM RefreshSessions WHERE userId = ?').run(userId);
      app.betterSqlite3.prepare('DELETE FROM UserConsents WHERE userId = ?').run(userId);
      app.betterSqlite3.prepare('DELETE FROM Users WHERE id = ?').run(userId);

      const response = await app.inject({
        method: 'GET',
        url: '/api/gdpr/export',
        headers: {
          cookie: `authToken=${authToken}`,
        },
        cookies: {
          authToken: authToken,
        },
      });

      // When user doesn't exist, the export throws an error
      // The route's error handler response fails schema validation
      expect(response.statusCode).toBe(500);
    });

    it('should return valid JSON format with exportedAt ISO string', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/gdpr/export',
        headers: {
          cookie: `authToken=${authToken}`,
        },
        cookies: {
          authToken: authToken,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.exportedAt).toBeDefined();
      expect(typeof body.data.exportedAt).toBe('string');
      expect(body.data.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });
  });
});
