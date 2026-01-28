import { PrismaLibSql } from '@prisma/adapter-libsql';
import type { Database } from 'better-sqlite3';
import DatabaseLib from 'better-sqlite3';

import { PrismaClient } from '../../src/generated/prisma/client.js';
import {
  exportAllUserData,
  exportConsents,
  exportSessions,
  exportUserProfile,
} from '../../src/utils/gdpr-export.js';

describe('gdpr-export utils', () => {
  let db: Database;
  let prisma: PrismaClient;
  let testDbPath: string;

  beforeEach(async () => {
    testDbPath = `./test-gdpr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.db`;
    db = new DatabaseLib(testDbPath);

    // Enable foreign key constraints
    db.pragma('foreign_keys = ON');

    db.exec(`
      CREATE TABLE IF NOT EXISTS Users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        firstname TEXT NOT NULL,
        lastname TEXT NOT NULL,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        email TEXT UNIQUE,
        avatar TEXT
      );
      CREATE TABLE IF NOT EXISTS RefreshSessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        jti TEXT NOT NULL UNIQUE,
        tokenHash TEXT NOT NULL UNIQUE,
        expiresAtMs INTEGER NOT NULL,
        createdAtMs INTEGER NOT NULL,
        revokedAtMs INTEGER,
        userAgent TEXT,
        FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS UserConsents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        consentGiven INTEGER NOT NULL,
        consentDate INTEGER NOT NULL,
        FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS Friendships (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        requesterId INTEGER NOT NULL,
        addresseeId INTEGER NOT NULL,
        status TEXT NOT NULL,
        createdAtMs INTEGER NOT NULL,
        updatedAtMs INTEGER,
        FOREIGN KEY (requesterId) REFERENCES Users(id) ON DELETE CASCADE,
        FOREIGN KEY (addresseeId) REFERENCES Users(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS Messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        senderId INTEGER NOT NULL,
        content TEXT NOT NULL,
        createdAtMs INTEGER NOT NULL,
        FOREIGN KEY (senderId) REFERENCES Users(id) ON DELETE CASCADE
      );
    `);

    // Create Prisma client with adapter pointing to the same database file
    const adapter = new PrismaLibSql({ url: `file:${testDbPath}` });
    prisma = new PrismaClient({ adapter, log: [] });
  });

  afterEach(async () => {
    await prisma.$disconnect();
    db.close();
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
      const stmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email, avatar) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const result = stmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com', 'avatar.jpg');
      const userId = Number(result.lastInsertRowid);

      const profile = await exportUserProfile(userId, prisma);

      expect(profile).toEqual({
        id: userId,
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
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email, avatar) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com', null);
      const userId = Number(userResult.lastInsertRowid);

      const now = Date.now();
      const future = now + 10000;
      const past = now - 10000;

      const sessionStmt = db.prepare(
        'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, revokedAtMs) VALUES (?, ?, ?, ?, ?, ?)'
      );
      sessionStmt.run(userId, 'jti1', 'hash1', future, now - 5000, null);
      sessionStmt.run(userId, 'jti2', 'hash2', past, now - 10000, null);
      sessionStmt.run(userId, 'jti3', 'hash3', future, now - 3000, now - 1000);

      const sessions = await exportSessions(userId, prisma);

      expect(sessions).toHaveLength(3);
      expect(sessions[0]?.isActive).toBe(false); // revoked
      expect(sessions[1]?.isActive).toBe(true); // future expiry, not revoked
      expect(sessions[2]?.isActive).toBe(false); // past expiry
    });

    it('should sort sessions by createdAtMs DESC', async () => {
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email, avatar) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com', null);
      const userId = Number(userResult.lastInsertRowid);

      const now = Date.now();
      const future = now + 10000;

      const sessionStmt = db.prepare(
        'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, revokedAtMs) VALUES (?, ?, ?, ?, ?, ?)'
      );
      sessionStmt.run(userId, 'jti1', 'hash1', future, now - 10000, null);
      sessionStmt.run(userId, 'jti2', 'hash2', future, now - 5000, null);
      sessionStmt.run(userId, 'jti3', 'hash3', future, now - 2000, null);

      const sessions = await exportSessions(userId, prisma);

      expect(sessions).toHaveLength(3);
      expect(sessions[0]?.createdAtMs).toBeGreaterThan(sessions[1]?.createdAtMs ?? 0);
      expect(sessions[1]?.createdAtMs).toBeGreaterThan(sessions[2]?.createdAtMs ?? 0);
    });
  });

  describe('exportConsents', () => {
    it('should return all consents with boolean conversion', async () => {
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email, avatar) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com', null);
      const userId = Number(userResult.lastInsertRowid);

      const now = Date.now();
      const consentStmt = db.prepare(
        'INSERT INTO UserConsents (userId, consentGiven, consentDate) VALUES (?, ?, ?)'
      );
      consentStmt.run(userId, 1, now - 10000);
      consentStmt.run(userId, 0, now - 5000);
      consentStmt.run(userId, 1, now - 2000);

      const consents = await exportConsents(userId, prisma);

      expect(consents).toHaveLength(3);
      expect(consents[0]?.consentGiven).toBe(true);
      expect(consents[1]?.consentGiven).toBe(false);
      expect(consents[2]?.consentGiven).toBe(true);
    });

    it('should sort consents by consentDate DESC', async () => {
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email, avatar) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com', null);
      const userId = Number(userResult.lastInsertRowid);

      const now = Date.now();
      const consentStmt = db.prepare(
        'INSERT INTO UserConsents (userId, consentGiven, consentDate) VALUES (?, ?, ?)'
      );
      consentStmt.run(userId, 1, now - 10000);
      consentStmt.run(userId, 1, now - 5000);
      consentStmt.run(userId, 1, now - 2000);

      const consents = await exportConsents(userId, prisma);

      expect(consents).toHaveLength(3);
      expect(consents[0]?.consentDate).toBeGreaterThan(consents[1]?.consentDate ?? 0);
      expect(consents[1]?.consentDate).toBeGreaterThan(consents[2]?.consentDate ?? 0);
    });
  });

  describe('exportAllUserData', () => {
    it('should return complete structure with exportedAt, userId, profile, sessions, consents, friends, messages', async () => {
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email, avatar) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com', null);
      const userId = Number(userResult.lastInsertRowid);

      const now = Date.now();
      const future = now + 10000;

      const sessionStmt = db.prepare(
        'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, revokedAtMs) VALUES (?, ?, ?, ?, ?, ?)'
      );
      sessionStmt.run(userId, 'jti1', 'hash1', future, now, null);

      const consentStmt = db.prepare(
        'INSERT INTO UserConsents (userId, consentGiven, consentDate) VALUES (?, ?, ?)'
      );
      consentStmt.run(userId, 1, now);

      const exportData = await exportAllUserData(userId, prisma);

      expect(exportData).toHaveProperty('exportedAt');
      expect(exportData.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      expect(exportData.userId).toBe(userId);
      expect(exportData.profile).toEqual({
        id: userId,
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
