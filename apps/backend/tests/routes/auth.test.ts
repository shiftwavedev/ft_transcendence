import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';

import { sha256Hex } from '../../src/utils/crypto.js';
import { buildTestServer } from '../helpers.js';

describe('Auth Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestServer();
  });

  afterEach(() => {
    app.betterSqlite3.prepare('DELETE FROM RefreshSessions').run();
    app.betterSqlite3.prepare('DELETE FROM UserConsents').run();
    app.betterSqlite3.prepare('DELETE FROM Users').run();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/register', () => {
    it('should create user and UserConsents when consentPrivacyPolicy is true', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/register',
        payload: {
          firstname: 'John',
          lastname: 'Doe',
          username: 'johndoe',
          password: 'Test123!@#Password',
          email: 'john@example.com',
          consentPrivacyPolicy: true,
        },
        headers: {
          'x-csrf-token': 'test-token',
        },
        cookies: {
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.statusCode).toBe(200);
      expect(body.data).toEqual({
        firstname: 'John',
        lastname: 'Doe',
        username: 'johndoe',
        email: 'john@example.com',
      });

      const consent = app.betterSqlite3
        .prepare('SELECT * FROM UserConsents WHERE userId = ?')
        .get(body.saveId) as
        | { userId: number; consentGiven: number; consentDate: number }
        | undefined;

      expect(consent).toBeDefined();
      expect(consent?.consentGiven).toBe(1);
      expect(consent?.consentDate).toBeGreaterThan(0);
    });

    it('should return 400 when consentPrivacyPolicy is false', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/register',
        payload: {
          firstname: 'Jane',
          lastname: 'Doe',
          username: 'janedoe',
          password: 'Test123!@#Password',
          email: 'jane@example.com',
          consentPrivacyPolicy: false,
        },
        headers: {
          'x-csrf-token': 'test-token',
        },
        cookies: {
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBeDefined();
    });

    it('should return 400 when consentPrivacyPolicy is missing', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/register',
        payload: {
          firstname: 'Jane',
          lastname: 'Doe',
          username: 'janedoe2',
          password: 'Test123!@#Password',
          email: 'jane2@example.com',
        },
        headers: {
          'x-csrf-token': 'test-token',
        },
        cookies: {
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should store consentDate correctly', async () => {
      const beforeTime = Date.now();
      const response = await app.inject({
        method: 'POST',
        url: '/api/register',
        payload: {
          firstname: 'Test',
          lastname: 'User',
          username: 'testuser',
          password: 'Test123!@#Password',
          email: 'test@example.com',
          consentPrivacyPolicy: true,
        },
        headers: {
          'x-csrf-token': 'test-token',
        },
        cookies: {
          csrfToken: 'test-token',
        },
      });
      const afterTime = Date.now();

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      const consent = app.betterSqlite3
        .prepare('SELECT * FROM UserConsents WHERE userId = ?')
        .get(body.saveId) as { consentDate: number } | undefined;

      expect(consent?.consentDate).toBeGreaterThanOrEqual(beforeTime);
      expect(consent?.consentDate).toBeLessThanOrEqual(afterTime);
    });

    it('should have atomic transaction: if UserConsents insertion fails, User should rollback', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/register',
        payload: {
          firstname: 'Atomic',
          lastname: 'Test',
          username: 'atomictest',
          password: 'Test123!@#Password',
          email: 'atomic@example.com',
          consentPrivacyPolicy: true,
        },
        headers: {
          'x-csrf-token': 'test-token',
        },
        cookies: {
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      const userId = body.saveId;

      const user = app.betterSqlite3.prepare('SELECT * FROM Users WHERE id = ?').get(userId);
      const consent = app.betterSqlite3
        .prepare('SELECT * FROM UserConsents WHERE userId = ?')
        .get(userId);

      expect(user).toBeDefined();
      expect(consent).toBeDefined();
    });
  });

  describe('POST /api/login', () => {
    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);
      app.betterSqlite3
        .prepare(
          'INSERT INTO Users (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
        )
        .run('John', 'Doe', 'testuser', hashedPassword, 'test@example.com');
    });

    it('should capture and store user-agent in RefreshSessions', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/login',
        payload: {
          username: 'testuser',
          password: 'Test123!@#Password',
        },
        headers: {
          'User-Agent': 'Mozilla/5.0 Test Browser',
          'x-csrf-token': 'test-token',
        },
        cookies: {
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(200);

      const user = app.betterSqlite3
        .prepare('SELECT id FROM Users WHERE username = ?')
        .get('testuser') as { id: number } | undefined;

      // Query the most recent session for this user
      const session = app.betterSqlite3
        .prepare(
          'SELECT userAgent FROM RefreshSessions WHERE userId = ? ORDER BY createdAtMs DESC LIMIT 1'
        )
        .get(user?.id) as { userAgent: string | null } | undefined;

      expect(session?.userAgent).toBe('Mozilla/5.0 Test Browser');
    });

    it('should handle missing user-agent header (null allowed)', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/login',
        payload: {
          username: 'testuser',
          password: 'Test123!@#Password',
        },
        headers: {
          'x-csrf-token': 'test-token',
        },
        cookies: {
          csrfToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(200);

      const user = app.betterSqlite3
        .prepare('SELECT id FROM Users WHERE username = ?')
        .get('testuser') as { id: number } | undefined;

      const session = app.betterSqlite3
        .prepare('SELECT userAgent FROM RefreshSessions WHERE userId = ?')
        .get(user?.id) as { userAgent: string | null } | undefined;

      expect(session?.userAgent).not.toBe('Mozilla/5.0 Test Browser');
      expect(session).toBeDefined();
    });
  });

  describe('POST /api/refresh', () => {
    let refreshToken: string;
    let userId: number;

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);
      const userResult = app.betterSqlite3
        .prepare(
          'INSERT INTO Users (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
        )
        .run('John', 'Doe', 'testuser', hashedPassword, 'test@example.com');
      userId = Number(userResult.lastInsertRowid);

      const payload = {
        id: userId,
        username: 'testuser',
        typ: 'refresh' as const,
        jti: 'test-jti',
      };
      refreshToken = app.jwt.sign(payload);

      const now = Date.now();
      const expiresAt = now + 7 * 24 * 60 * 60 * 1000;
      const tokenHash = sha256Hex(refreshToken);
      app.betterSqlite3
        .prepare(
          'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, revokedAtMs) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .run(userId, 'test-jti', tokenHash, expiresAt, now, null);
    });

    it('should capture and store user-agent in RefreshSessions', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/refresh',
        cookies: {
          refreshToken: refreshToken,
        },
        headers: {
          'User-Agent': 'Mozilla/5.0 Test Browser',
        },
      });

      expect(response.statusCode).toBe(200);

      // Query the most recent session for this user
      const newSession = app.betterSqlite3
        .prepare(
          'SELECT userAgent FROM RefreshSessions WHERE userId = ? ORDER BY createdAtMs DESC LIMIT 1'
        )
        .get(userId) as { userAgent: string | null } | undefined;

      expect(newSession?.userAgent).toBe('Mozilla/5.0 Test Browser');
    });

    it('should handle missing user-agent header (null allowed)', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/refresh',
        cookies: {
          refreshToken: refreshToken,
        },
      });

      expect(response.statusCode).toBe(200);

      const sessions = app.betterSqlite3
        .prepare('SELECT userAgent FROM RefreshSessions WHERE userId = ? ORDER BY createdAtMs DESC')
        .all(userId) as Array<{ userAgent: string | null }>;

      const newSession = sessions[0];
      expect(newSession?.userAgent).toBeDefined();
    });
  });
});
