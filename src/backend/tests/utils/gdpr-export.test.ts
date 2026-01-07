import type { Database } from 'better-sqlite3';
import DatabaseLib from 'better-sqlite3';

import {
  exportAllUserData,
  exportConsents,
  exportSessions,
  exportUserProfile,
} from '../../src/utils/gdpr-export.js';

describe('gdpr-export utils', () => {
  let db: Database;

  beforeEach(() => {
    db = new DatabaseLib(':memory:');
    db.exec(`
      CREATE TABLE IF NOT EXISTS Users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        firstname TEXT NOT NULL,
        lastname TEXT NOT NULL,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        email TEXT UNIQUE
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
        FOREIGN KEY (userId) REFERENCES Users(id)
      );
      CREATE TABLE IF NOT EXISTS UserConsents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        consentGiven INTEGER NOT NULL,
        consentDate INTEGER NOT NULL,
        FOREIGN KEY (userId) REFERENCES Users(id)
      );
    `);
  });

  afterEach(() => {
    db.close();
  });

  describe('exportUserProfile', () => {
    it('should return user profile data correctly', () => {
      const stmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
      );
      const result = stmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com');
      const userId = Number(result.lastInsertRowid);

      const profile = exportUserProfile(userId, db);

      expect(profile).toEqual({
        id: userId,
        firstname: 'John',
        lastname: 'Doe',
        username: 'johndoe',
        email: 'john@example.com',
      });
    });

    it('should throw error if user not found', () => {
      expect(() => exportUserProfile(999, db)).toThrow('User not found');
    });
  });

  describe('exportSessions', () => {
    it('should return all sessions with isActive calculated', () => {
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com');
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

      const sessions = exportSessions(userId, db);

      expect(sessions).toHaveLength(3);
      expect(sessions[0]?.isActive).toBe(false); // revoked
      expect(sessions[1]?.isActive).toBe(true); // future expiry, not revoked
      expect(sessions[2]?.isActive).toBe(false); // past expiry
    });

    it('should sort sessions by createdAtMs DESC', () => {
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com');
      const userId = Number(userResult.lastInsertRowid);

      const now = Date.now();
      const future = now + 10000;

      const sessionStmt = db.prepare(
        'INSERT INTO RefreshSessions (userId, jti, tokenHash, expiresAtMs, createdAtMs, revokedAtMs) VALUES (?, ?, ?, ?, ?, ?)'
      );
      sessionStmt.run(userId, 'jti1', 'hash1', future, now - 10000, null);
      sessionStmt.run(userId, 'jti2', 'hash2', future, now - 5000, null);
      sessionStmt.run(userId, 'jti3', 'hash3', future, now - 2000, null);

      const sessions = exportSessions(userId, db);

      expect(sessions).toHaveLength(3);
      expect(sessions[0]?.createdAtMs).toBeGreaterThan(sessions[1]?.createdAtMs ?? 0);
      expect(sessions[1]?.createdAtMs).toBeGreaterThan(sessions[2]?.createdAtMs ?? 0);
    });
  });

  describe('exportConsents', () => {
    it('should return all consents with boolean conversion', () => {
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com');
      const userId = Number(userResult.lastInsertRowid);

      const now = Date.now();
      const consentStmt = db.prepare(
        'INSERT INTO UserConsents (userId, consentGiven, consentDate) VALUES (?, ?, ?)'
      );
      consentStmt.run(userId, 1, now - 10000);
      consentStmt.run(userId, 0, now - 5000);
      consentStmt.run(userId, 1, now - 2000);

      const consents = exportConsents(userId, db);

      expect(consents).toHaveLength(3);
      expect(consents[0]?.consentGiven).toBe(true);
      expect(consents[1]?.consentGiven).toBe(false);
      expect(consents[2]?.consentGiven).toBe(true);
    });

    it('should sort consents by consentDate DESC', () => {
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com');
      const userId = Number(userResult.lastInsertRowid);

      const now = Date.now();
      const consentStmt = db.prepare(
        'INSERT INTO UserConsents (userId, consentGiven, consentDate) VALUES (?, ?, ?)'
      );
      consentStmt.run(userId, 1, now - 10000);
      consentStmt.run(userId, 1, now - 5000);
      consentStmt.run(userId, 1, now - 2000);

      const consents = exportConsents(userId, db);

      expect(consents).toHaveLength(3);
      expect(consents[0]?.consentDate).toBeGreaterThan(consents[1]?.consentDate ?? 0);
      expect(consents[1]?.consentDate).toBeGreaterThan(consents[2]?.consentDate ?? 0);
    });
  });

  describe('exportAllUserData', () => {
    it('should return complete structure with exportedAt, userId, profile, sessions, consents', () => {
      const userStmt = db.prepare(
        'INSERT INTO Users (firstname, lastname, username, password, email) VALUES (?, ?, ?, ?, ?)'
      );
      const userResult = userStmt.run('John', 'Doe', 'johndoe', 'hashed', 'john@example.com');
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

      const exportData = exportAllUserData(userId, db);

      expect(exportData).toHaveProperty('exportedAt');
      expect(exportData.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      expect(exportData.userId).toBe(userId);
      expect(exportData.profile).toEqual({
        id: userId,
        firstname: 'John',
        lastname: 'Doe',
        username: 'johndoe',
        email: 'john@example.com',
      });
      expect(exportData.sessions).toHaveLength(1);
      expect(exportData.consents).toHaveLength(1);
    });
  });
});
