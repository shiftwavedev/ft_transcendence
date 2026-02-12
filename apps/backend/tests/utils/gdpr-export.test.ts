import { PrismaLibSql } from '@prisma/adapter-libsql';

import { PrismaClient } from '../../src/generated/prisma/client.js';
import {
  exportAllUserData,
  exportConsents,
  exportSessions,
  exportUserProfile,
} from '../../src/utils/gdpr-export.js';
import { createTestDatabase } from '../utils/testDatabase.js';

describe('gdpr-export utils', () => {
  let prisma: PrismaClient;
  let testDbPath: string;

  beforeEach(async () => {
    testDbPath = `./test-gdpr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.db`;

    // Create Prisma client
    const adapter = new PrismaLibSql({ url: `file:${testDbPath}` });
    prisma = new PrismaClient({ adapter, log: [] });

    // Create schema using Prisma migrations (single source of truth)
    await createTestDatabase(prisma);
  });

  afterEach(async () => {
    await prisma.$disconnect();
    // Clean up test database file
    try {
      const fs = await import('node:fs/promises');
      await fs.unlink(testDbPath);
    } catch {
      // Ignore errors if file doesn't exist
    }
  });

  describe('exportUserProfile', () => {
    it('should return user profile data correctly', async () => {
      const user = await prisma.users.create({
        data: {
          firstname: 'John',
          lastname: 'Doe',
          username: 'johndoe',
          password: 'hashed',
          email: 'john@example.com',
          avatar: 'avatar.jpg',
        },
      });

      const profile = await exportUserProfile(user.id, prisma);

      expect(profile).toEqual({
        id: user.id,
        firstname: 'John',
        lastname: 'Doe',
        username: 'johndoe',
        email: 'john@example.com',
        avatar: 'avatar.jpg',
      });
    });

    it('should throw error if user not found', async () => {
      await expect(exportUserProfile(999, prisma)).rejects.toThrow('User not found');
    });
  });

  describe('exportSessions', () => {
    it('should return all sessions with isActive calculated', async () => {
      const user = await prisma.users.create({
        data: {
          firstname: 'John',
          lastname: 'Doe',
          username: 'johndoe',
          password: 'hashed',
          email: 'john@example.com',
          avatar: null,
        },
      });

      const now = Date.now();
      const future = now + 10000;
      const past = now - 10000;

      await prisma.refreshSessions.create({
        data: {
          userId: user.id,
          jti: 'jti1',
          tokenHash: 'hash1',
          expiresAtMs: future,
          createdAtMs: now - 5000,
          revokedAtMs: null,
        },
      });
      await prisma.refreshSessions.create({
        data: {
          userId: user.id,
          jti: 'jti2',
          tokenHash: 'hash2',
          expiresAtMs: past,
          createdAtMs: now - 10000,
          revokedAtMs: null,
        },
      });
      await prisma.refreshSessions.create({
        data: {
          userId: user.id,
          jti: 'jti3',
          tokenHash: 'hash3',
          expiresAtMs: future,
          createdAtMs: now - 3000,
          revokedAtMs: now - 1000,
        },
      });

      const sessions = await exportSessions(user.id, prisma);

      expect(sessions).toHaveLength(3);
      expect(sessions[0]?.isActive).toBe(false); // revoked
      expect(sessions[1]?.isActive).toBe(true); // future expiry, not revoked
      expect(sessions[2]?.isActive).toBe(false); // past expiry
    });

    it('should sort sessions by createdAtMs DESC', async () => {
      const user = await prisma.users.create({
        data: {
          firstname: 'John',
          lastname: 'Doe',
          username: 'johndoe',
          password: 'hashed',
          email: 'john@example.com',
          avatar: null,
        },
      });

      const now = Date.now();
      const future = now + 10000;

      await prisma.refreshSessions.create({
        data: {
          userId: user.id,
          jti: 'jti1',
          tokenHash: 'hash1',
          expiresAtMs: future,
          createdAtMs: now - 10000,
          revokedAtMs: null,
        },
      });
      await prisma.refreshSessions.create({
        data: {
          userId: user.id,
          jti: 'jti2',
          tokenHash: 'hash2',
          expiresAtMs: future,
          createdAtMs: now - 5000,
          revokedAtMs: null,
        },
      });
      await prisma.refreshSessions.create({
        data: {
          userId: user.id,
          jti: 'jti3',
          tokenHash: 'hash3',
          expiresAtMs: future,
          createdAtMs: now - 2000,
          revokedAtMs: null,
        },
      });

      const sessions = await exportSessions(user.id, prisma);

      expect(sessions).toHaveLength(3);
      expect(sessions[0]?.createdAtMs).toBeGreaterThan(sessions[1]?.createdAtMs ?? 0);
      expect(sessions[1]?.createdAtMs).toBeGreaterThan(sessions[2]?.createdAtMs ?? 0);
    });
  });

  describe('exportConsents', () => {
    it('should return all consents with boolean conversion', async () => {
      const user = await prisma.users.create({
        data: {
          firstname: 'John',
          lastname: 'Doe',
          username: 'johndoe',
          password: 'hashed',
          email: 'john@example.com',
          avatar: null,
        },
      });

      const now = Date.now();
      await prisma.userConsents.create({
        data: {
          userId: user.id,
          consentGiven: 1,
          consentDate: now - 10000,
        },
      });
      await prisma.userConsents.create({
        data: {
          userId: user.id,
          consentGiven: 0,
          consentDate: now - 5000,
        },
      });
      await prisma.userConsents.create({
        data: {
          userId: user.id,
          consentGiven: 1,
          consentDate: now - 2000,
        },
      });

      const consents = await exportConsents(user.id, prisma);

      expect(consents).toHaveLength(3);
      expect(consents[0]?.consentGiven).toBe(true);
      expect(consents[1]?.consentGiven).toBe(false);
      expect(consents[2]?.consentGiven).toBe(true);
    });

    it('should sort consents by consentDate DESC', async () => {
      const user = await prisma.users.create({
        data: {
          firstname: 'John',
          lastname: 'Doe',
          username: 'johndoe',
          password: 'hashed',
          email: 'john@example.com',
          avatar: null,
        },
      });

      const now = Date.now();
      await prisma.userConsents.create({
        data: {
          userId: user.id,
          consentGiven: 1,
          consentDate: now - 10000,
        },
      });
      await prisma.userConsents.create({
        data: {
          userId: user.id,
          consentGiven: 1,
          consentDate: now - 5000,
        },
      });
      await prisma.userConsents.create({
        data: {
          userId: user.id,
          consentGiven: 1,
          consentDate: now - 2000,
        },
      });

      const consents = await exportConsents(user.id, prisma);

      expect(consents).toHaveLength(3);
      expect(consents[0]?.consentDate).toBeGreaterThan(consents[1]?.consentDate ?? 0);
      expect(consents[1]?.consentDate).toBeGreaterThan(consents[2]?.consentDate ?? 0);
    });
  });

  describe('exportAllUserData', () => {
    it('should return complete structure with exportedAt, userId, profile, sessions, consents, friends, messages', async () => {
      const user = await prisma.users.create({
        data: {
          firstname: 'John',
          lastname: 'Doe',
          username: 'johndoe',
          password: 'hashed',
          email: 'john@example.com',
          avatar: null,
        },
      });

      const now = Date.now();
      const future = now + 10000;

      await prisma.refreshSessions.create({
        data: {
          userId: user.id,
          jti: 'jti1',
          tokenHash: 'hash1',
          expiresAtMs: future,
          createdAtMs: now,
          revokedAtMs: null,
        },
      });

      await prisma.userConsents.create({
        data: {
          userId: user.id,
          consentGiven: 1,
          consentDate: now,
        },
      });

      const exportData = await exportAllUserData(user.id, prisma);

      expect(exportData).toHaveProperty('exportedAt');
      expect(exportData.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      expect(exportData.userId).toBe(user.id);
      expect(exportData.profile).toEqual({
        id: user.id,
        firstname: 'John',
        lastname: 'Doe',
        username: 'johndoe',
        email: 'john@example.com',
        avatar: null,
      });
      expect(exportData.sessions).toHaveLength(1);
      expect(exportData.consents).toHaveLength(1);
      expect(exportData.friends).toEqual([]);
      expect(exportData.messages).toEqual([]);
    });
  });
});
