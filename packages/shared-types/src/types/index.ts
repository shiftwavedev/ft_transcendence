/**
 * @file Type definitions for ft_transcendence
 *
 * This file contains:
 * - Legacy interfaces still used by backend (JwtPayload, ProfilInfos, RefreshSessionInfo, etc.)
 * - Modern Zod schemas and types (UserProfile, userProfileSchema)
 * - GDPR export types
 *
 * @remarks New types should preferably be defined as Zod schemas in schemas/ directory
 */

import { z } from 'zod';

// =============================================================================
// Authentication & JWT
// =============================================================================

/**
 * JWT token payload structure
 * Used in authentication middleware and token generation
 */
export interface JwtPayload {
  id: number;
  username: string;
  role?: string;
  typ?: 'access' | 'refresh';
  jti?: string;
  iat?: number;
  exp?: number;
}

// =============================================================================
// User Profile Types
// =============================================================================

/**
 * User profile information (subset)
 * Used in backend route handlers for database queries
 */
export interface ProfilInfos {
  firstname: string;
  lastname: string;
  username: string;
  email?: string;
}

/**
 * User profile type for frontend usage
 * Represents the combined user data from profile API responses
 *
 * @see profileResponseSchema - Source schema for API validation
 * @see mapToUserProfile - Transformation function in frontend/lib/api.ts
 * @remarks This type combines data.id and profil.* fields from the API response
 */
export type UserProfile = {
  id: number;
  username: string;
  firstname: string;
  lastname: string;
  email: string;
  avatar: string | null;
  avatarUrl: string;
  role?: string;
  language?: string;
};

/**
 * Zod schema for UserProfile validation
 * Provides runtime validation of user profile data
 *
 * @example
 * const profile = userProfileSchema.parse(data); // Throws if invalid
 * const result = userProfileSchema.safeParse(data); // Returns {success: boolean}
 */
export const userProfileSchema = z.object({
  id: z.number(),
  username: z.string(),
  firstname: z.string(),
  lastname: z.string(),
  email: z.string(),
  avatar: z.string().nullable(),
  avatarUrl: z.string(),
  role: z.string().optional(),
  language: z.string().optional(),
});

// =============================================================================
// Session Management
// =============================================================================

/**
 * Refresh session information
 * Used in backend database queries for session management
 */
export interface RefreshSessionInfo {
  id: number;
  jti: string;
  createdAtMs: number;
  expiresAtMs: number;
  revokedAtMs: number | null;
  userAgent?: string | null;
  isCurrent?: boolean;
}

// =============================================================================
// GDPR & Data Export
// =============================================================================

/**
 * User consent record from database
 * Tracks user's consent for privacy policy
 */
export interface UserConsent {
  id: number;
  userId: number;
  consentGiven: boolean;
  consentDate: number;
}

/**
 * User profile for GDPR export
 * Used in backend GDPR export utility
 */
export interface UserProfileExport {
  id: number;
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  avatar: string | null;
  createdAt?: number;
}

/**
 * Session export data
 * Used in backend GDPR export utility
 */
export interface SessionExport {
  id: number;
  createdAtMs: number;
  expiresAtMs: number;
  revokedAtMs: number | null;
  isActive: boolean;
}

/**
 * Consent export data
 * Used in backend GDPR export utility
 */
export interface ConsentExport {
  id: number;
  consentGiven: boolean;
  consentDate: number;
}

/**
 * Friend export data
 * Used in backend GDPR export utility
 */
export interface FriendsExport {
  username: string;
}

/**
 * Messages export data
 * Used in backend GDPR export utility
 */
export interface MessagesExport {
  message: string;
  createdAtMs: number;
}

/**
 * Complete GDPR export data structure
 * Contains all user data for GDPR compliance
 */
export interface GdprExportData {
  exportedAt: string;
  userId: number;
  profile: UserProfileExport;
  sessions: SessionExport[];
  friends: FriendsExport[];
  messages: MessagesExport[];
  consents: ConsentExport[];
}
