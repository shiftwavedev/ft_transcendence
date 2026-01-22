import type {
  ConsentExport,
  FriendsExport,
  GdprExportData,
  SessionExport,
  MessagesExport,
  UserProfileExport,
} from '@ft-transcendence/shared-types';
import { type Database } from 'better-sqlite3';

import { decryptMessage } from './crypto.js';

interface UserRecord {
  id: number;
  firstname: string;
  lastname: string;
  username: string;
  password: string;
  email: string;
  avatar: string | null;
}

interface SessionRecord {
  id: number;
  createdAtMs: number;
  expiresAtMs: number;
  revokedAtMs: number | null;
}

export function exportUserProfile(userId: number, db: Database): UserProfileExport {
  const stmt = db.prepare<[number], UserRecord>('SELECT * FROM Users WHERE id = ?');
  const user = stmt.get(userId);

  if (!user) {
    throw new Error('User not found');
  }

  return {
    id: user.id,
    firstname: user.firstname,
    lastname: user.lastname,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
  };
}

export function exportSessions(userId: number, db: Database): SessionExport[] {
  const stmt = db.prepare<[number], SessionRecord>(
    'SELECT id, createdAtMs, expiresAtMs, revokedAtMs FROM RefreshSessions WHERE userId = ? ORDER BY createdAtMs DESC'
  );
  const sessions = stmt.all(userId) as SessionRecord[];
  const now = Date.now();

  return sessions.map((session) => ({
    id: session.id,
    createdAtMs: session.createdAtMs,
    expiresAtMs: session.expiresAtMs,
    revokedAtMs: session.revokedAtMs,
    isActive: session.revokedAtMs === null && session.expiresAtMs > now,
  }));
}

interface ConsentRecord {
  id: number;
  consentGiven: number;
  consentDate: number;
}

export function exportConsents(userId: number, db: Database): ConsentExport[] {
  const stmt = db.prepare<[number], ConsentRecord>(
    'SELECT id, consentGiven, consentDate FROM UserConsents WHERE userId = ? ORDER BY consentDate DESC'
  );
  const consents = stmt.all(userId) as ConsentRecord[];

  return consents.map((consent) => ({
    id: consent.id,
    consentGiven: consent.consentGiven === 1,
    consentDate: consent.consentDate,
  }));
}

interface FriendRecord {
  id: number;
  requesterId: number;
  addresseeId: number;
  status: string;
  createdAtMs: number;
}

interface FriendUserRecord {
  id: number;
  username: string;
  firstname: string;
  lastname: string;
  avatar: string | null;
}

export function exportFriends(userId: number, db: Database): FriendsExport[] {
  const stmt = db.prepare<[number, number], FriendRecord>(
    `SELECT id, requesterId, addresseeId, status, createdAtMs 
     FROM Friendships 
     WHERE (requesterId = ? OR addresseeId = ?) AND status = 'accepted'
     ORDER BY createdAtMs DESC`
  );
  const friendships = stmt.all(userId, userId) as FriendRecord[];

  return friendships.map((friendship) => {
    const friendUserId =
      friendship.requesterId === userId ? friendship.addresseeId : friendship.requesterId;

    const userStmt = db.prepare<[number], FriendUserRecord>(
      'SELECT id, username, firstname, lastname, avatar FROM Users WHERE id = ?'
    );
    const friend = userStmt.get(friendUserId);

    if (!friend) {
      throw new Error(`Friend user not found: ${friendUserId}`);
    }

    return {
      username: friend.username,
    };
  });
}

interface MessagesUserRecord {
  id: number;
  senderId: number;
  content: string;
  createdAtMs: number;
}

export function exportMessages(userId: number, db: Database): MessagesExport[] {
  const stmt = db.prepare<[number], MessagesUserRecord>(
    `SELECT id, senderId, content, createdAtMs 
     FROM Messages 
     WHERE senderId = ?
     ORDER BY createdAtMs DESC`
  );
  const messages = stmt.all(userId) as MessagesUserRecord[];

  return messages.map((message) => ({
    message: decryptMessage(message.content),
    createdAtMs: message.createdAtMs,
  }));
}

export function exportAllUserData(userId: number, db: Database): GdprExportData {
  const profile = exportUserProfile(userId, db);
  const sessions = exportSessions(userId, db);
  const friends = exportFriends(userId, db);
  const messages = exportMessages(userId, db);
  const consents = exportConsents(userId, db);

  return {
    exportedAt: new Date().toISOString(),
    userId,
    profile,
    sessions,
    friends,
    messages,
    consents,
  };
}
