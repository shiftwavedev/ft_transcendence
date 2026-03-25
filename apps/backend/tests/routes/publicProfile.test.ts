import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';

import { buildTestServer } from '../helpers.js';

describe('Public Profile Routes', () => {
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
    await app.prisma.users.deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/users/:username', () => {
    it('should return public profile for existing user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/testuser',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.statusCode).toBe(200);
      expect(body.message).toBe("Profil de l'utilisateur testuser");
      expect(body.data).toEqual({
        id: userId,
        username: 'testuser',
        firstname: 'John',
        lastname: 'Doe',
        email: 'test@example.com',
        avatar: null,
        avatarUrl: '/avatars/default.webp',
      });
    });

    it('should return 500 if user does not exist', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/nonexistent',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('User not found');
    });

    it('should return 401 if not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/testuser',
      });

      expect(response.statusCode).toBe(401);
    });

    it('should return correct avatar URL when avatar is set', async () => {
      await app.prisma.users.update({
        where: { id: userId },
        data: { avatar: `${userId}.webp` },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/users/testuser',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.avatar).toBe(`${userId}.webp`);
      expect(body.data.avatarUrl).toBe(`/avatars/${userId}.webp`);
    });

    it('should return default avatar URL when avatar is null', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/testuser',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.avatar).toBeNull();
      expect(body.data.avatarUrl).toBe('/avatars/default.webp');
    });
  });
});
