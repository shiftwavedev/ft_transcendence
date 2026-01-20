import type {
  ConsentExport,
  FriendsExport,
  GdprExportData,
  SessionExport,
  UserProfileExport,
} from '@ft-transcendence/shared-types';
import { type Database } from 'better-sqlite3';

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

/**
 * @brief Exports all friend relationships for GDPR compliance
 * @param userId - User ID to export friends for
 * @param db - Database instance (better-sqlite3)
 * @returns Array of friend relationships with user details
 * @throws Error if a friend user is not found in database
 * @security Only exports accepted friendships and public profile data
 * @since Phase 3 - User Interactions
 */
export function exportFriends(userId: number, db: Database): FriendsExport[] {
  // Récupérer toutes les relations d'amitié où l'utilisateur est impliqué
  const stmt = db.prepare<[number, number], FriendRecord>(
    `SELECT id, requesterId, addresseeId, status, createdAtMs 
     FROM Friendships 
     WHERE (requesterId = ? OR addresseeId = ?) AND status = 'accepted'
     ORDER BY createdAtMs DESC`
  );
  const friendships = stmt.all(userId, userId) as FriendRecord[];

  // Pour chaque relation, récupérer les informations de l'ami
  return friendships.map((friendship) => {
    // Déterminer qui est l'ami (l'autre personne dans la relation)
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

export function exportAllUserData(userId: number, db: Database): GdprExportData {
  const profile = exportUserProfile(userId, db);
  const sessions = exportSessions(userId, db);
  const friends = exportFriends(userId, db);
  const consents = exportConsents(userId, db);

  return {
    exportedAt: new Date().toISOString(),
    userId,
    profile,
    sessions,
    friends,
    consents,
  };
}

// interface FriendRecord {
//   id: number;
//   requesterId: number;
//   addresseeId : number;
//   status: boolean;
//   createdAtMs: number;
//   updatedAtMs: number;
// }

// interface FriendUserRecord {
//   username: string;
//   createdAt: number;
//   initiatedByMe: boolean;
// }
