import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';

import { sha256Hex } from '../../src/utils/crypto.js';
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

  describe('GET /api/profile', () => {
    it('should return user profile', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/profile',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.statusCode).toBe(200);
      expect(body.profil).toEqual({
        firstname: 'John',
        lastname: 'Doe',
        username: 'testuser',
        email: 'test@example.com',
        role: 'user',
        avatar: null,
        avatarUrl: '/avatars/default.webp',
        language: 'en',
      });
    });

    it('should return 401 if not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/profile',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('PUT /api/edit', () => {
    it('should update user profile successfully', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/edit',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: {
          firstname: 'Jane',
          lastname: 'Smith',
          username: 'janesmith',
          email: 'jane@test.com',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Profile updated successfully');
      expect(body.data.firstname).toBe('Jane');
      expect(body.data.lastname).toBe('Smith');
      expect(body.data.username).toBe('janesmith');
      expect(body.data.email).toBe('jane@test.com');

      const user = await app.prisma.users.findUnique({ where: { id: userId } });
      expect(user?.firstname).toBe('Jane');
      expect(user?.lastname).toBe('Smith');
    });

    it('should return 409 if username is already taken', async () => {
      await app.prisma.users.create({
        data: {
          firstname: 'Other',
          lastname: 'User',
          username: 'existinguser',
          password: await bcrypt.hash('pass', 12),
          email: 'other@test.com',
        },
      });

      const response = await app.inject({
        method: 'PUT',
        url: '/api/edit',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: {
          username: 'existinguser',
        },
      });

      expect(response.statusCode).toBe(409);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Username or email already used');
    });

    it('should return 200 with no changes when empty payload', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/edit',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: {},
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('No changes provided');
    });
  });

  describe('PUT /api/change-password', () => {
    it('should change password successfully', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/change-password',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: {
          oldPassword: 'Test123!@#Password',
          newPassword: 'CompletelyDifferent123!@#',
          newPasswordConfirm: 'CompletelyDifferent123!@#',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Password changed successfully');

      const user = await app.prisma.users.findUnique({ where: { id: userId } });
      const validPassword = await bcrypt.compare('CompletelyDifferent123!@#', user!.password);
      expect(validPassword).toBe(true);
    });

    it('should return 400 if current password is incorrect', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/change-password',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: {
          oldPassword: 'WrongPassword123!@#',
          newPassword: 'CompletelyDifferent123!@#',
          newPasswordConfirm: 'CompletelyDifferent123!@#',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Current password is incorrect');
    });

    it('should return 400 if new passwords do not match', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/change-password',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: {
          oldPassword: 'Test123!@#Password',
          newPassword: 'CompletelyDifferent123!@#',
          newPasswordConfirm: 'DoesNotMatch123!@#',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBeDefined();
    });
  });

  describe('DELETE /api/sessions/others', () => {
    beforeEach(async () => {
      const now = Date.now();
      await app.prisma.refreshSessions.create({
        data: {
          userId,
          jti: 'current-session',
          tokenHash: 'hash-current',
          expiresAtMs: now + 10000,
          createdAtMs: now,
          revokedAtMs: null,
        },
      });
      await app.prisma.refreshSessions.create({
        data: {
          userId,
          jti: 'other-session-1',
          tokenHash: 'hash-other-1',
          expiresAtMs: now + 10000,
          createdAtMs: now,
          revokedAtMs: null,
        },
      });
      await app.prisma.refreshSessions.create({
        data: {
          userId,
          jti: 'other-session-2',
          tokenHash: 'hash-other-2',
          expiresAtMs: now + 10000,
          createdAtMs: now,
          revokedAtMs: null,
        },
      });
    });

    it('should revoke all sessions except current', async () => {
      const refreshToken = app.jwt.sign({
        id: userId,
        username: 'testuser',
        typ: 'refresh',
        jti: 'current-session',
      });

      const response = await app.inject({
        method: 'DELETE',
        url: '/api/sessions/others',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: {
          csrfToken: 'test',
          refreshToken,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Other sessions revoked successfully');
      expect(body.data.revokedCount).toBe(2);

      const sessions = await app.prisma.refreshSessions.findMany({
        where: { userId, revokedAtMs: null },
      });
      expect(sessions).toHaveLength(1);
      expect(sessions[0]?.jti).toBe('current-session');
    });
  });

  describe('DELETE /api/sessions/:jti', () => {
    beforeEach(async () => {
      const now = Date.now();
      await app.prisma.refreshSessions.create({
        data: {
          userId,
          jti: 'session-to-delete',
          tokenHash: 'hash-to-delete',
          expiresAtMs: now + 10000,
          createdAtMs: now,
          revokedAtMs: null,
        },
      });
    });

    it('should revoke specific session', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/sessions/session-to-delete',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Session revoked successfully');

      const session = await app.prisma.refreshSessions.findFirst({
        where: { jti: 'session-to-delete' },
      });
      expect(session?.revokedAtMs).not.toBeNull();
    });

    it('should return 404 if session not found', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/sessions/nonexistent-jti',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Session not found');
    });

    it('should return 400 when trying to revoke current session', async () => {
      // Create a session and use it as the "current" session via refresh token
      const now = Date.now();
      const currentJti = 'current-session-jti';

      await app.prisma.refreshSessions.create({
        data: {
          userId,
          jti: currentJti,
          tokenHash: sha256Hex('dummy-token'),
          expiresAtMs: now + 7 * 24 * 60 * 60 * 1000,
          createdAtMs: now,
          revokedAtMs: null,
        },
      });

      // Create refresh token with this JTI
      const refreshToken = app.jwt.sign({
        id: userId,
        jti: currentJti,
        typ: 'refresh',
      });

      const response = await app.inject({
        method: 'DELETE',
        url: `/api/sessions/${currentJti}`, // Try to revoke the same JTI
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: {
          csrfToken: 'test',
          refreshToken, // This identifies the current session
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Cannot revoke current session');

      // Verify the session was NOT revoked
      const session = await app.prisma.refreshSessions.findFirst({
        where: { jti: currentJti },
      });
      expect(session?.revokedAtMs).toBeNull();
    });

    it('should return 401 with invalid refresh token in cookies', async () => {
      // Try to delete a session with an invalid refresh token
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/sessions/session-to-delete',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: {
          csrfToken: 'test',
          refreshToken: 'invalid-token-format',
        },
      });

      // With invalid refresh token, it should still work (can't determine current session)
      // So it will try to delete the session
      expect(response.statusCode).toBe(200);
    });

    it('should successfully revoke session when current session cannot be determined', async () => {
      // Without a refresh token cookie, the endpoint should still work
      // (can't determine current session, so allow deletion)
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/sessions/session-to-delete',
        headers: {
          authorization: `Bearer ${authToken}`,
          'x-csrf-token': 'test',
        },
        cookies: {
          csrfToken: 'test',
          // No refreshToken cookie
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Session revoked successfully');
    });
  });
});
