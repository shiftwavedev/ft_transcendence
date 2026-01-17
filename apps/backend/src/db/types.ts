/**
 * @file Database type definitions for better-sqlite3 queries
 *
 * These types provide strict typing for database query results.
 * They mirror the schema defined in schema.sql.
 */

/**
 * User record as stored in the database.
 * @security This includes the password hash - NEVER expose to frontend.
 */
export interface UserRow {
  id: number;
  firstname: string;
  lastname: string;
  username: string;
  password: string;
  email: string;
  avatar: string | null;
}

/**
 * Refresh session record for JWT token management.
 */
export interface RefreshSessionRow {
  id: number;
  userId: number;
  jti: string;
  tokenHash: string;
  expiresAtMs: number;
  createdAtMs: number;
  revokedAtMs: number | null;
  userAgent: string | null;
}

/**
 * User consent record for GDPR compliance.
 */
export interface UserConsentRow {
  id: number;
  userId: number;
  consentGiven: number; // SQLite stores booleans as 0/1
  consentDate: number;
}

/**
 * Partial session info used for session listing.
 */
export interface SessionInfo {
  id: number;
  jti: string;
  createdAtMs: number;
  expiresAtMs: number;
  revokedAtMs: number | null;
  userAgent: string | null;
}

/**
 * Login attempt record for account lockout.
 */
export interface LoginAttemptRow {
  id: number;
  username: string;
  ipAddress: string | null;
  attemptedAtMs: number;
  successful: number; // 0 = failed, 1 = success
}
