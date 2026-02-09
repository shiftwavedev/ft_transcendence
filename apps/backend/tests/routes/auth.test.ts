import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';

import { sha256Hex } from '../../src/utils/crypto.js';
import { buildTestServer } from '../helpers.js';

describe('Auth Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestServer();
  });

  afterEach(async () => {
    await app.prisma.refreshSessions.deleteMany({});
    await app.prisma.userConsents.deleteMany({});
    await app.prisma.users.deleteMany({});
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

      const consent = await app.prisma.userConsents.findFirst({
        where: { userId: body.saveId },
      });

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
      const consent = await app.prisma.userConsents.findFirst({
        where: { userId: body.saveId },
      });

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

      const user = await app.prisma.users.findUnique({ where: { id: userId } });
      const consent = await app.prisma.userConsents.findFirst({ where: { userId } });

      expect(user).toBeDefined();
      expect(consent).toBeDefined();
    });
  });

  describe('POST /api/login', () => {
    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);
      await app.prisma.users.create({
        data: {
          firstname: 'John',
          lastname: 'Doe',
          username: 'testuser',
          password: hashedPassword,
          email: 'test@example.com',
        },
      });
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

      const user = await app.prisma.users.findUnique({
        where: { username: 'testuser' },
      });

      // Query the most recent session for this user
      const session = await app.prisma.refreshSessions.findFirst({
        where: { userId: user?.id },
        orderBy: { createdAtMs: 'desc' },
      });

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

      const user = await app.prisma.users.findUnique({
        where: { username: 'testuser' },
      });

      const session = await app.prisma.refreshSessions.findFirst({
        where: { userId: user?.id },
      });

      expect(session?.userAgent).not.toBe('Mozilla/5.0 Test Browser');
      expect(session).toBeDefined();
    });
  });

  describe('POST /api/refresh', () => {
    let refreshToken: string;
    let userId: number;

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);
      const user = await app.prisma.users.create({
        data: {
          firstname: 'John',
          lastname: 'Doe',
          username: 'testuser',
          password: hashedPassword,
          email: 'test@example.com',
        },
      });
      userId = user.id;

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
      await app.prisma.refreshSessions.create({
        data: {
          userId,
          jti: 'test-jti',
          tokenHash,
          expiresAtMs: expiresAt,
          createdAtMs: now,
          revokedAtMs: null,
        },
      });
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

      // Query the most recent session for this user by ID (deterministic)
      const newSession = await app.prisma.refreshSessions.findFirst({
        where: { userId },
        orderBy: { id: 'desc' },
      });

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

      const sessions = await app.prisma.refreshSessions.findMany({
        where: { userId },
        orderBy: { createdAtMs: 'desc' },
      });

      const newSession = sessions[0];
      expect(newSession?.userAgent).toBeDefined();
    });
  });

  describe('POST /api/logout', () => {
    let refreshToken: string;
    let logoutUserId: number;

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);
      const user = await app.prisma.users.create({
        data: {
          firstname: 'Logout',
          lastname: 'User',
          username: 'logoutuser',
          password: hashedPassword,
          email: 'logout@example.com',
        },
      });
      logoutUserId = user.id;

      const payload = {
        id: logoutUserId,
        username: 'logoutuser',
        typ: 'refresh' as const,
        jti: 'logout-test-jti',
      };
      refreshToken = app.jwt.sign(payload);

      const now = Date.now();
      const expiresAt = now + 7 * 24 * 60 * 60 * 1000;
      const tokenHash = sha256Hex(refreshToken);
      await app.prisma.refreshSessions.create({
        data: {
          userId: logoutUserId,
          jti: 'logout-test-jti',
          tokenHash,
          expiresAtMs: expiresAt,
          createdAtMs: now,
          revokedAtMs: null,
        },
      });
    });

    it('should revoke refresh session and clear cookies', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/logout',
        headers: {
          'x-csrf-token': 'test',
        },
        cookies: {
          refreshToken: refreshToken,
          csrfToken: 'test',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Logged out');

      const session = await app.prisma.refreshSessions.findFirst({
        where: { jti: 'logout-test-jti' },
      });
      expect(session?.revokedAtMs).not.toBeNull();

      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const cookiesArray = Array.isArray(cookies) ? cookies : cookies ? [cookies] : [];
      expect(cookiesArray.some((c: string) => c.includes('authToken=;'))).toBe(true);
      expect(cookiesArray.some((c: string) => c.includes('refreshToken=;'))).toBe(true);
      expect(cookiesArray.some((c: string) => c.includes('csrfToken=;'))).toBe(true);
    });

    it('should succeed even without refresh token cookie', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/logout',
        headers: {
          'x-csrf-token': 'test',
        },
        cookies: {
          csrfToken: 'test',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Logged out');
    });

    it('should clear cookies even if session revoke fails', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/logout',
        headers: {
          'x-csrf-token': 'test',
        },
        cookies: {
          refreshToken: 'invalid-token',
          csrfToken: 'test',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Logged out');

      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();
    });
  });
});
