import type { GdprExportData, SessionExport, UserProfileExport } from '@ft-transcendence/shared';
import { type Database } from 'better-sqlite3';

interface UserRecord {
  id: number;
  firstname: string;
  lastname: string;
  username: string;
  password: string;
  email: string;
}

interface SessionRecord {
  id: number;
  jti: string;
  createdAtMs: number;
  expiresAtMs: number;
  revokedAtMs: number | null;
  replacedByJti: string | null;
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

export function exportAllUserData(userId: number, db: Database): GdprExportData {
  const profile = exportUserProfile(userId, db);
  const sessions = exportSessions(userId, db);

  return {
    exportedAt: new Date().toISOString(),
    userId,
    profile,
    sessions,
  };
}
