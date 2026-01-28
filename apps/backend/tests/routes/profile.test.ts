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
    const user = await app.prisma.users.create({
      data: {
        firstname: 'John',
        lastname: 'Doe',
        username: 'testuser',
        password: hashedPassword,
        email: 'test@example.com',
        avatar: null,
      },
    });
    userId = user.id;

    const payload = {
      id: userId,
      username: 'testuser',
      typ: 'access' as const,
    };
    authToken = app.jwt.sign(payload);
  });

  afterEach(async () => {
    await app.prisma.refreshSessions.deleteMany({});
    await app.prisma.userConsents.deleteMany({});
    await app.prisma.users.deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  describe('DELETE /api/delete-account', () => {
    beforeEach(async () => {
      const now = Date.now();
      await app.prisma.refreshSessions.create({
        data: {
          userId,
          jti: 'jti1',
          tokenHash: 'hash1',
          expiresAtMs: now + 10000,
          createdAtMs: now,
          revokedAtMs: null,
        },
      });
      await app.prisma.userConsents.create({
        data: {
          userId,
          consentGiven: 1,
          consentDate: now,
        },
      });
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

      const user = await app.prisma.users.findUnique({ where: { id: userId } });
      expect(user).toBeNull();

      const sessions = await app.prisma.refreshSessions.findMany({ where: { userId } });
      expect(sessions).toHaveLength(0);

      const consents = await app.prisma.userConsents.findMany({ where: { userId } });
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

      const user = await app.prisma.users.findUnique({ where: { id: userId } });
      expect(user).toBeDefined();
    });
  });

  describe('GET /api/sessions', () => {
    beforeEach(async () => {
      const now = Date.now();
      await app.prisma.refreshSessions.create({
        data: {
          userId,
          jti: 'jti1',
          tokenHash: 'hash1',
          expiresAtMs: now + 10000,
          createdAtMs: now - 5000,
          revokedAtMs: null,
          userAgent: 'Mozilla/5.0 Test Browser',
        },
      });
      await app.prisma.refreshSessions.create({
        data: {
          userId,
          jti: 'jti2',
          tokenHash: 'hash2',
          expiresAtMs: now + 10000,
          createdAtMs: now - 3000,
          revokedAtMs: null,
          userAgent: null,
        },
      });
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
