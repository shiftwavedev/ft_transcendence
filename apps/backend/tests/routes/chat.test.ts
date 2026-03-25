import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';

import { encrypt } from '../../src/utils/crypto.js';
import { buildTestServer } from '../helpers.js';

describe('Chat Routes', () => {
  let app: FastifyInstance;
  let authToken: string;
  let userId: number;
  let otherUserId: number;

  beforeAll(async () => {
    // Set encryption key for tests
    process.env.ENCRYPTION_KEY = 'test-encryption-key-for-chat-tests-32bytes';
    app = await buildTestServer();
  });

  beforeEach(async () => {
    // Create test user
    const hashedPassword = await bcrypt.hash('Test123!@#Password', 12);
    const user = await app.prisma.users.create({
      data: {
        firstname: 'Test',
        lastname: 'User',
        username: 'testuser',
        password: hashedPassword,
        email: 'test@example.com',
      },
    });
    userId = user.id;

    // Create another user for testing
    const otherUser = await app.prisma.users.create({
      data: {
        firstname: 'Other',
        lastname: 'User',
        username: 'otheruser',
        password: hashedPassword,
        email: 'other@example.com',
      },
    });
    otherUserId = otherUser.id;

    const payload = {
      id: userId,
      username: 'testuser',
      typ: 'access' as const,
    };
    authToken = app.jwt.sign(payload);
  });

  afterEach(async () => {
    await app.prisma.messages.deleteMany({});
    await app.prisma.refreshSessions.deleteMany({});
    await app.prisma.userConsents.deleteMany({});
    await app.prisma.users.deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/chat/history', () => {
    it('should return empty array when no messages exist', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/chat/history',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.statusCode).toBe(200);
      expect(body.data.messages).toEqual([]);
    });

    it('should return decrypted messages in chronological order', async () => {
      const now = Date.now();

      // Create test messages (encrypted)
      const message1Content = 'First message';
      const message2Content = 'Second message';
      const message3Content = 'Third message';

      await app.prisma.messages.create({
        data: {
          senderId: userId,
          content: encrypt(message1Content),
          createdAtMs: now - 2000,
        },
      });

      await app.prisma.messages.create({
        data: {
          senderId: otherUserId,
          content: encrypt(message2Content),
          createdAtMs: now - 1000,
        },
      });

      await app.prisma.messages.create({
        data: {
          senderId: userId,
          content: encrypt(message3Content),
          createdAtMs: now,
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/chat/history',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.messages).toHaveLength(3);

      // Verify chronological order (oldest first)
      expect(body.data.messages[0].content).toBe(message1Content);
      expect(body.data.messages[1].content).toBe(message2Content);
      expect(body.data.messages[2].content).toBe(message3Content);

      // Verify decryption worked
      expect(body.data.messages[0].senderId).toBe(userId);
      expect(body.data.messages[1].senderId).toBe(otherUserId);
      expect(body.data.messages[2].senderId).toBe(userId);
    });

    it('should include sender information with messages', async () => {
      await app.prisma.messages.create({
        data: {
          senderId: userId,
          content: encrypt('Test message'),
          createdAtMs: Date.now(),
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/chat/history',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.messages).toHaveLength(1);

      const message = body.data.messages[0];
      expect(message.senderId).toBe(userId);
      expect(message.senderUsername).toBe('testuser');
      expect(message.senderAvatarUrl).toBe('/avatars/default.webp');
      expect(message.content).toBe('Test message');
      expect(message.createdAt).toBeGreaterThan(0);
    });

    it('should return maximum 50 messages', async () => {
      const now = Date.now();

      // Create 60 messages
      const messages = Array.from({ length: 60 }, (_, i) => ({
        senderId: userId,
        content: encrypt(`Message ${i + 1}`),
        createdAtMs: now + i,
      }));

      await app.prisma.messages.createMany({
        data: messages,
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/chat/history',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.messages).toHaveLength(50);

      // Should return the 50 most recent messages
      // Since we reversed them, check that oldest is "Message 11"
      expect(body.data.messages[0].content).toBe('Message 11');
      expect(body.data.messages[49].content).toBe('Message 60');
    });

    it('should reject unauthenticated requests', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/chat/history',
      });

      expect(response.statusCode).toBe(401);
    });

    it('should include custom avatar URL when user has avatar', async () => {
      // Set custom avatar for user
      await app.prisma.users.update({
        where: { id: userId },
        data: { avatar: `${userId}.webp` },
      });

      await app.prisma.messages.create({
        data: {
          senderId: userId,
          content: encrypt('Test with avatar'),
          createdAtMs: Date.now(),
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/chat/history',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.messages[0].senderAvatarUrl).toBe(`/avatars/${userId}.webp`);
    });

    it('should handle messages with special characters and emojis', async () => {
      const specialContent = 'Hello! 👋 This has émojis & special chars: <>&"\'';
      await app.prisma.messages.create({
        data: {
          senderId: userId,
          content: encrypt(specialContent),
          createdAtMs: Date.now(),
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/chat/history',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.messages[0].content).toBe(specialContent);
    });

    it('should handle long messages (500 chars limit)', async () => {
      const longContent = 'a'.repeat(500);
      await app.prisma.messages.create({
        data: {
          senderId: userId,
          content: encrypt(longContent),
          createdAtMs: Date.now(),
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/chat/history',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.messages[0].content).toBe(longContent);
    });
  });

  describe('Chat Message Encryption', () => {
    it('should store messages encrypted in database', async () => {
      const plaintext = 'This should be encrypted';
      const encryptedContent = encrypt(plaintext);

      const message = await app.prisma.messages.create({
        data: {
          senderId: userId,
          content: encryptedContent,
          createdAtMs: Date.now(),
        },
      });

      // Verify encrypted content is different from plaintext
      expect(message.content).not.toBe(plaintext);

      // Verify encrypted content is in expected format
      // Format is base64(iv):base64(authTag):base64(encrypted)
      const parts = message.content.split(':');
      expect(parts.length).toBeGreaterThanOrEqual(2); // At least IV and encrypted data
      expect(parts[0]).toBeTruthy(); // IV
      expect(parts[parts.length - 1]).toBeTruthy(); // Encrypted data
    });

    it('should decrypt messages correctly when fetching history', async () => {
      const plaintexts = [
        'Message one',
        'Message two with unicode: 你好',
        'Message three with emojis 🎉🎊',
      ];

      // Create messages with incrementing timestamps to ensure correct ordering
      let baseTimestamp = Date.now();
      for (const text of plaintexts) {
        await app.prisma.messages.create({
          data: {
            senderId: userId,
            content: encrypt(text),
            createdAtMs: baseTimestamp++,
          },
        });
      }

      const response = await app.inject({
        method: 'GET',
        url: '/api/chat/history',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      const body = JSON.parse(response.body);
      const contents = body.data.messages.map((m: { content: string }) => m.content);
      expect(contents).toEqual(plaintexts);
    });
  });
});
