import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';

import { buildTestServer } from '../helpers.js';

describe('Friends Routes', () => {
  let app: FastifyInstance;
  let user1Id: number;
  let user2Id: number;
  let user3Id: number;
  let token1: string;
  let token2: string;
  let token3: string;

  beforeAll(async () => {
    app = await buildTestServer();
  });

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);

    // Create 3 test users
    const user1 = await app.prisma.users.create({
      data: {
        firstname: 'User',
        lastname: 'One',
        username: 'user1',
        password: hashedPassword,
        email: 'user1@test.com',
      },
    });
    user1Id = user1.id;
    token1 = app.jwt.sign({ id: user1Id, username: 'user1', typ: 'access' });

    const user2 = await app.prisma.users.create({
      data: {
        firstname: 'User',
        lastname: 'Two',
        username: 'user2',
        password: hashedPassword,
        email: 'user2@test.com',
      },
    });
    user2Id = user2.id;
    token2 = app.jwt.sign({ id: user2Id, username: 'user2', typ: 'access' });

    const user3 = await app.prisma.users.create({
      data: {
        firstname: 'User',
        lastname: 'Three',
        username: 'user3',
        password: hashedPassword,
        email: 'user3@test.com',
      },
    });
    user3Id = user3.id;
    token3 = app.jwt.sign({ id: user3Id, username: 'user3', typ: 'access' });
  });

  afterEach(async () => {
    await app.prisma.friendships.deleteMany({});
    await app.prisma.users.deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/friends/request', () => {
    it('should send friend request successfully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/friends/request',
        headers: {
          authorization: `Bearer ${token1}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: { userId: user2Id },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Friend request sent');

      const friendship = await app.prisma.friendships.findFirst({
        where: { requesterId: user1Id, addresseeId: user2Id },
      });
      expect(friendship?.status).toBe('pending');
    });

    it('should return 400 when sending request to yourself', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/friends/request',
        headers: {
          authorization: `Bearer ${token1}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: { userId: user1Id },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Cannot send friend request to yourself');
    });

    it('should return 404 when target user does not exist', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/friends/request',
        headers: {
          authorization: `Bearer ${token1}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: { userId: 99999 },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('User not found');
    });

    it('should return 400 when friendship already exists', async () => {
      await app.prisma.friendships.create({
        data: {
          requesterId: user1Id,
          addresseeId: user2Id,
          status: 'pending',
          createdAtMs: Date.now(),
        },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/api/friends/request',
        headers: {
          authorization: `Bearer ${token1}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: { userId: user2Id },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Friendship already exists or pending');
    });

    it('should return 401 if not authenticated', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/friends/request',
        payload: { userId: user2Id },
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('PUT /api/friends/respond', () => {
    beforeEach(async () => {
      // User1 sends request to User2
      await app.prisma.friendships.create({
        data: {
          requesterId: user1Id,
          addresseeId: user2Id,
          status: 'pending',
          createdAtMs: Date.now(),
        },
      });
    });

    it('should accept friend request', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/friends/respond',
        headers: {
          authorization: `Bearer ${token2}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: { requesterId: user1Id, accept: true },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Friend request accepted');

      const friendship = await app.prisma.friendships.findFirst({
        where: { requesterId: user1Id, addresseeId: user2Id },
      });
      expect(friendship?.status).toBe('accepted');
    });

    it('should reject friend request', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/friends/respond',
        headers: {
          authorization: `Bearer ${token2}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: { requesterId: user1Id, accept: false },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Friend request rejected');

      const friendship = await app.prisma.friendships.findFirst({
        where: { requesterId: user1Id, addresseeId: user2Id },
      });
      expect(friendship?.status).toBe('rejected');
    });

    it('should return 404 if friend request not found', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/friends/respond',
        headers: {
          authorization: `Bearer ${token3}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
        payload: { requesterId: user1Id, accept: true },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Friend request not found');
    });
  });

  describe('DELETE /api/friends/:userId', () => {
    beforeEach(async () => {
      await app.prisma.friendships.create({
        data: {
          requesterId: user1Id,
          addresseeId: user2Id,
          status: 'accepted',
          createdAtMs: Date.now(),
        },
      });
    });

    it('should remove friend successfully', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/friends/${user2Id}`,
        headers: {
          authorization: `Bearer ${token1}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Friend removed');

      const friendship = await app.prisma.friendships.findFirst({
        where: {
          OR: [
            { requesterId: user1Id, addresseeId: user2Id },
            { requesterId: user2Id, addresseeId: user1Id },
          ],
        },
      });
      expect(friendship).toBeNull();
    });

    it('should succeed even if friendship does not exist', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/friends/${user3Id}`,
        headers: {
          authorization: `Bearer ${token1}`,
          'x-csrf-token': 'test',
        },
        cookies: { csrfToken: 'test' },
      });

      expect(response.statusCode).toBe(200);
    });
  });

  describe('GET /api/friends', () => {
    beforeEach(async () => {
      await app.prisma.friendships.create({
        data: {
          requesterId: user1Id,
          addresseeId: user2Id,
          status: 'accepted',
          createdAtMs: Date.now(),
        },
      });

      await app.prisma.friendships.create({
        data: {
          requesterId: user3Id,
          addresseeId: user1Id,
          status: 'accepted',
          createdAtMs: Date.now(),
        },
      });
    });

    it('should return list of friends', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/friends',
        headers: {
          authorization: `Bearer ${token1}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.statusCode).toBe(200);
      expect(body.message).toBe('Friends list');
      expect(body.data.friendslist).toHaveLength(2);

      const usernames = body.data.friendslist.map((f: { username: string }) => f.username);
      expect(usernames).toContain('user2');
      expect(usernames).toContain('user3');
    });

    it('should return empty list if no friends', async () => {
      await app.prisma.friendships.deleteMany({});

      const response = await app.inject({
        method: 'GET',
        url: '/api/friends',
        headers: {
          authorization: `Bearer ${token1}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.friendslist).toHaveLength(0);
    });

    it('should include avatarUrl in response', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/friends',
        headers: {
          authorization: `Bearer ${token1}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.friendslist[0]).toHaveProperty('avatarUrl');
      expect(body.data.friendslist[0].avatarUrl).toBe('/avatars/default.webp');
    });
  });

  describe('GET /api/friends/user/:userId', () => {
    beforeEach(async () => {
      await app.prisma.friendships.create({
        data: {
          requesterId: user2Id,
          addresseeId: user3Id,
          status: 'accepted',
          createdAtMs: Date.now(),
        },
      });
    });

    it('should return friends list of specific user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/friends/user/${user2Id}`,
        headers: {
          authorization: `Bearer ${token1}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.statusCode).toBe(200);
      expect(body.data.friendslist).toHaveLength(1);
      expect(body.data.friendslist[0].username).toBe('user3');
    });

    it('should return 404 if user does not exist', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/friends/user/99999',
        headers: {
          authorization: `Bearer ${token1}`,
        },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('User not found');
    });

    it('should return empty list if user has no friends', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/friends/user/${user1Id}`,
        headers: {
          authorization: `Bearer ${token2}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.friendslist).toHaveLength(0);
    });
  });

  describe('GET /api/friends/pending', () => {
    beforeEach(async () => {
      await app.prisma.friendships.create({
        data: {
          requesterId: user2Id,
          addresseeId: user1Id,
          status: 'pending',
          createdAtMs: Date.now() - 1000,
        },
      });

      await app.prisma.friendships.create({
        data: {
          requesterId: user3Id,
          addresseeId: user1Id,
          status: 'pending',
          createdAtMs: Date.now(),
        },
      });
    });

    it('should return pending friend requests', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/friends/pending',
        headers: {
          authorization: `Bearer ${token1}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.statusCode).toBe(200);
      expect(body.message).toBe('Pending requests');
      expect(body.data.friendslist).toHaveLength(2);

      const usernames = body.data.friendslist.map((f: { username: string }) => f.username);
      expect(usernames).toContain('user2');
      expect(usernames).toContain('user3');
    });

    it('should return empty list if no pending requests', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/friends/pending',
        headers: {
          authorization: `Bearer ${token2}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.friendslist).toHaveLength(0);
    });

    it('should include createdAtMs in response', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/friends/pending',
        headers: {
          authorization: `Bearer ${token1}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.friendslist[0]).toHaveProperty('createdAtMs');
      expect(typeof body.data.friendslist[0].createdAtMs).toBe('number');
    });
  });
});
