import type {
  RegisterInfos,
  UserProfile,
  CreateGame,
  CreateGameResponse,
  AvailableRoom,
  AchievementEntry,
  FriendsLeaderboardEntry,
  PlayerStats,
  MatchHistoryEntry,
  AdminOverview,
  TimeSeriesPoint,
  ModeSplit,
  TopPlayer,
  AdminGameEntry,
  AdminUserEntry,
  AdminEditUserBody,
} from '@ft-transcendence/shared-types';
import {
  avatarDeleteResponseSchema,
  avatarUploadResponseSchema,
  editProfileResponseSchema,
  gdprExportResponseSchema,
  loginResponseSchema,
  profileResponseSchema,
  registerResponseSchema,
  sessionsResponseSchema,
  successResponseSchema,
  userProfileSchema,
  publicProfileResponseSchema,
  friendsListResponseSchema,
  createGameResponseSchema,
  availableRoomsResponseSchema,
  achievementsResponseSchema,
  friendsLeaderboardResponseSchema,
  statsResponseSchema,
  matchHistoryResponseSchema,
} from '@ft-transcendence/shared-types';

import { ApiError, fetchValidated } from './apiError';
import { API_BASE } from '../config';

// Re-export ApiError for backward compatibility
export { ApiError };

/**
 * Map profile API response to UserProfile
 *
 * @remarks Backend returns split structure: {data: {id, username}, profil: {firstname, lastname, username, email, avatar, avatarUrl}}
 * This function merges them into a single UserProfile object for frontend usage
 *
 * @param response - Profile response from backend
 * @returns Validated UserProfile object
 */
function mapToUserProfile(response: {
  data: { id: number; username: string };
  profil: {
    firstname: string;
    lastname: string;
    username: string;
    email: string;
    avatar: string | null;
    avatarUrl: string;
    role: string;
    language: string;
  };
}): UserProfile {
  const profile: UserProfile = {
    id: response.data.id,
    username: response.profil.username,
    firstname: response.profil.firstname,
    lastname: response.profil.lastname,
    email: response.profil.email,
    avatar: response.profil.avatar,
    avatarUrl: response.profil.avatarUrl,
    role: response.profil.role,
    language: response.profil.language,
  };

  // Runtime validation with Zod
  return userProfileSchema.parse(profile);
}

/**
 * Get a cookie value by name
 */
function getCookie(name: string): string | undefined {
  const cookies = document.cookie ? document.cookie.split('; ') : [];
  for (const c of cookies) {
    const idx = c.indexOf('=');
    const k = idx >= 0 ? c.slice(0, idx) : c;
    if (k === name) return decodeURIComponent(idx >= 0 ? c.slice(idx + 1) : '');
  }
  return undefined;
}

/**
 * Ensure we have a CSRF token cookie and return its value
 * Fetches from GET /api/csrf if not present
 */
async function getOrFetchCsrfToken(): Promise<string | undefined> {
  const existing = getCookie('csrfToken');
  if (existing) return existing;
  await fetch(`${API_BASE}/api/csrf`, { credentials: 'include' });
  return getCookie('csrfToken');
}

export const api = {
  /**
   * Get current authenticated user
   */
  getCurrentUser: async (): Promise<UserProfile | null> => {
    if (localStorage.getItem('isAuthenticated') !== 'true') {
      return null;
    }

    try {
      const response = await fetchValidated(`${API_BASE}/api/profile`, profileResponseSchema, {
        method: 'GET',
        credentials: 'include',
      });

      return mapToUserProfile(response);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        localStorage.removeItem('isAuthenticated');
        return null;
      }
      throw error;
    }
  },

  /**
   * Login with credentials
   */
  login: async (credentials: { username: string; password: string }): Promise<UserProfile> => {
    const csrfToken = await getOrFetchCsrfToken();

    await fetchValidated(`${API_BASE}/api/login`, loginResponseSchema, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
      body: JSON.stringify(credentials),
    });

    localStorage.setItem('isAuthenticated', 'true');
    const user = await api.getCurrentUser();
    if (!user) throw new Error('Failed to fetch user after login');
    return user;
  },

  /**
   * Register new user
   */
  register: async (data: RegisterInfos): Promise<UserProfile> => {
    const csrfToken = await getOrFetchCsrfToken();

    await fetchValidated(`${API_BASE}/api/register`, registerResponseSchema, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
      body: JSON.stringify(data),
    });

    localStorage.setItem('isAuthenticated', 'true');
    const user = await api.getCurrentUser();
    if (!user) throw new Error('Failed to fetch user after registration');
    return user;
  },

  /**
   * Logout current user
   */
  logout: async (): Promise<void> => {
    const csrfToken = await getOrFetchCsrfToken();

    try {
      await fetchValidated(`${API_BASE}/api/logout`, successResponseSchema, {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
        },
      });
    } finally {
      localStorage.removeItem('isAuthenticated');
    }
  },

  /**
   * Update user profile
   */
  updateProfile: async (
    data: Partial<UserProfile>,
    currentUserId: number
  ): Promise<UserProfile> => {
    const csrfToken = await getOrFetchCsrfToken();

    const response = await fetchValidated(`${API_BASE}/api/edit`, editProfileResponseSchema, {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
      body: JSON.stringify(data),
    });

    // editProfileResponse doesn't include id, so we merge it from the current user
    const profile: UserProfile = {
      id: currentUserId,
      username: response.data.username,
      firstname: response.data.firstname,
      lastname: response.data.lastname,
      email: response.data.email,
      avatar: response.data.avatar,
      avatarUrl: response.data.avatarUrl,
      role: (data as UserProfile).role,
      language: response.data.language,
    };

    return userProfileSchema.parse(profile);
  },

  /**
   * Change user password
   */
  changePassword: async (data: {
    oldPassword: string;
    newPassword: string;
    newPasswordConfirm: string;
  }): Promise<void> => {
    const csrfToken = await getOrFetchCsrfToken();

    await fetchValidated(`${API_BASE}/api/change-password`, successResponseSchema, {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
      body: JSON.stringify(data),
    });
  },

  /**
   * Get active sessions
   */
  getSessions: async (): Promise<{
    sessions: Array<{
      id: number;
      jti: string;
      createdAtMs: number;
      expiresAtMs: number;
      revokedAtMs: number | null;
      userAgent?: string | null;
      isCurrent?: boolean;
    }>;
  }> => {
    const response = await fetchValidated(`${API_BASE}/api/sessions`, sessionsResponseSchema, {
      method: 'GET',
      credentials: 'include',
    });

    return {
      sessions: response.data.sessions,
    };
  },

  /**
   * Revoke a specific session
   */
  revokeSession: async (jti: string): Promise<void> => {
    const csrfToken = await getOrFetchCsrfToken();

    await fetchValidated(`${API_BASE}/api/sessions/${jti}`, successResponseSchema, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
    });
  },

  /**
   * Revoke all other sessions except current
   */
  revokeOtherSessions: async (): Promise<void> => {
    const csrfToken = await getOrFetchCsrfToken();

    await fetchValidated(`${API_BASE}/api/sessions/others`, successResponseSchema, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
    });
  },

  /**
   * Export user data (GDPR)
   */
  exportUserData: async (): Promise<unknown> => {
    const response = await fetchValidated(`${API_BASE}/api/gdpr/export`, gdprExportResponseSchema, {
      method: 'GET',
      credentials: 'include',
    });
    return response.data;
  },

  /**
   * Delete user account
   */
  deleteAccount: async (data: { password: string }): Promise<void> => {
    const csrfToken = await getOrFetchCsrfToken();

    try {
      await fetchValidated(`${API_BASE}/api/delete-account`, successResponseSchema, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
        },
        body: JSON.stringify(data),
      });
    } finally {
      localStorage.removeItem('isAuthenticated');
    }
  },

  /**
   * Upload user avatar
   */
  uploadAvatar: async (file: File): Promise<{ avatar: string; avatarUrl: string }> => {
    const csrfToken = await getOrFetchCsrfToken();

    const formData = new FormData();
    formData.append('avatar', file);

    const response = await fetchValidated(
      `${API_BASE}/api/avatar/upload`,
      avatarUploadResponseSchema,
      {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
        },
        body: formData,
      }
    );

    return response.data;
  },

  /**
   * Delete user avatar (revert to default)
   */
  deleteAvatar: async (): Promise<void> => {
    const csrfToken = await getOrFetchCsrfToken();

    await fetchValidated(`${API_BASE}/api/avatar`, avatarDeleteResponseSchema, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
    });
  },

  /**
   * Get all friends
   */
  getMyFriends: async () => {
    const response = await fetchValidated(`${API_BASE}/api/friends`, friendsListResponseSchema, {
      method: 'GET',
      credentials: 'include',
    });
    return response.data;
  },

  /**
   * Get friends of a specific user by their ID
   */
  getFriendsOfUser: async (userId: number) => {
    const response = await fetchValidated(
      `${API_BASE}/api/friends/user/${userId}`,
      friendsListResponseSchema,
      {
        method: 'GET',
        credentials: 'include',
      }
    );
    return response.data;
  },

  /**
   * Send a friend request to invite someone
   */

  sendRequest: async (userId: number) => {
    const csrfToken = await getOrFetchCsrfToken();
    await fetchValidated(`${API_BASE}/api/friends/request`, successResponseSchema, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
      body: JSON.stringify({ userId }),
    });
  },

  respond: async (requesterId: number, accept: boolean) => {
    const csrfToken = await getOrFetchCsrfToken();
    await fetchValidated(`${API_BASE}/api/friends/respond`, successResponseSchema, {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
      body: JSON.stringify({ requesterId, accept }),
    });
  },

  removeFriend: async (userId: number) => {
    const csrfToken = await getOrFetchCsrfToken();
    await fetchValidated(`${API_BASE}/api/friends/${userId}`, successResponseSchema, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
    });
  },

  /**
   * get the status
   */
  getPending: async () => {
    const response = await fetchValidated(
      `${API_BASE}/api/friends/pending`,
      friendsListResponseSchema,
      {
        method: 'GET',
        credentials: 'include',
      }
    );
    return response.data;
  },

  /**
   * Get public profile of a user by username
   */
  getUserProfile: async (username: string): Promise<UserProfile> => {
    const response = await fetchValidated(
      `${API_BASE}/api/users/${encodeURIComponent(username)}`,
      publicProfileResponseSchema,
      {
        method: 'GET',
        credentials: 'include',
      }
    );
    return response.data;
  },

  /**
   * Create a new game room
   */
  createGame: async (data: CreateGame): Promise<CreateGameResponse['data']> => {
    const csrfToken = await getOrFetchCsrfToken();

    const response = await fetchValidated(`${API_BASE}/api/game/create`, createGameResponseSchema, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
      body: JSON.stringify(data),
    });

    return response.data;
  },

  /**
   * Get list of available public game rooms
   */
  getPublicRooms: async (): Promise<AvailableRoom[]> => {
    const response = await fetchValidated(
      `${API_BASE}/api/game/rooms`,
      availableRoomsResponseSchema,
      {
        method: 'GET',
        credentials: 'include',
      }
    );
    return response.data.rooms;
  },

  /**
   * Get friends leaderboard (current user + accepted friends), sorted by win rate
   */
  getFriendsLeaderboard: async (): Promise<FriendsLeaderboardEntry[]> => {
    const response = await fetchValidated(
      `${API_BASE}/api/stats/friends`,
      friendsLeaderboardResponseSchema,
      { method: 'GET', credentials: 'include' }
    );
    return response.data;
  },

  /**
   * Get current user's statistics
   */
  getMyStats: async (): Promise<PlayerStats> => {
    const response = await fetchValidated(`${API_BASE}/api/stats/me`, statsResponseSchema, {
      method: 'GET',
      credentials: 'include',
    });
    return response.data;
  },

  /**
   * Get another user's statistics by userId
   */
  getUserStats: async (userId: number): Promise<PlayerStats> => {
    const response = await fetchValidated(
      `${API_BASE}/api/stats/user/${userId}`,
      statsResponseSchema,
      {
        method: 'GET',
        credentials: 'include',
      }
    );
    return response.data;
  },

  /**
   * Get current user's match history
   */
  getMyMatchHistory: async (limit: number = 20): Promise<MatchHistoryEntry[]> => {
    const response = await fetchValidated(
      `${API_BASE}/api/stats/history/me?limit=${limit}`,
      matchHistoryResponseSchema,
      {
        method: 'GET',
        credentials: 'include',
      }
    );
    return response.data.history;
  },

  /**
   * Get another user's match history by userId
   */
  getUserMatchHistory: async (userId: number, limit: number = 20): Promise<MatchHistoryEntry[]> => {
    const response = await fetchValidated(
      `${API_BASE}/api/stats/history/user/${userId}?limit=${limit}`,
      matchHistoryResponseSchema,
      {
        method: 'GET',
        credentials: 'include',
      }
    );
    return response.data.history;
  },

  // ── Achievements endpoints ───────────────────────────────────────────────

  /**
   * Get all achievements for a user (unlocked + locked)
   */
  getAchievements: async (userId: number): Promise<AchievementEntry[]> => {
    const response = await fetchValidated(
      `${API_BASE}/api/achievements/${userId}`,
      achievementsResponseSchema,
      { method: 'GET', credentials: 'include' }
    );
    return response.data.achievements;
  },

  // ── Admin endpoints ──────────────────────────────────────────────────────

  /**
   * Get global platform overview KPIs (admin only)
   */
  getAdminOverview: async (): Promise<AdminOverview> => {
    const res = await fetch(`${API_BASE}/api/admin/stats/overview`, { credentials: 'include' });
    if (!res.ok) throw new ApiError('Failed to fetch admin overview', res.status);
    const json = await res.json();
    return json.data as AdminOverview;
  },

  /**
   * Get daily game creation counts for the last N days (admin only)
   */
  getAdminGamesOverTime: async (days = 30): Promise<TimeSeriesPoint[]> => {
    const res = await fetch(`${API_BASE}/api/admin/stats/games-over-time?days=${days}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new ApiError('Failed to fetch games over time', res.status);
    const json = await res.json();
    return json.data as TimeSeriesPoint[];
  },

  /**
   * Get daily registration counts for the last N days (admin only)
   */
  getAdminRegistrationsOverTime: async (days = 30): Promise<TimeSeriesPoint[]> => {
    const res = await fetch(`${API_BASE}/api/admin/stats/registrations-over-time?days=${days}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new ApiError('Failed to fetch registrations over time', res.status);
    const json = await res.json();
    return json.data as TimeSeriesPoint[];
  },

  /**
   * Get game mode distribution (admin only)
   */
  getAdminModeDistribution: async (): Promise<ModeSplit[]> => {
    const res = await fetch(`${API_BASE}/api/admin/stats/mode-distribution`, {
      credentials: 'include',
    });
    if (!res.ok) throw new ApiError('Failed to fetch mode distribution', res.status);
    const json = await res.json();
    return json.data as ModeSplit[];
  },

  /**
   * Get top players leaderboard (admin only)
   */
  getAdminTopPlayers: async (limit = 10): Promise<TopPlayer[]> => {
    const res = await fetch(`${API_BASE}/api/admin/stats/top-players?limit=${limit}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new ApiError('Failed to fetch top players', res.status);
    const json = await res.json();
    return json.data as TopPlayer[];
  },

  /**
   * Get paginated list of all games (admin only)
   */
  getAdminGames: async (
    limit = 20,
    offset = 0
  ): Promise<{ data: AdminGameEntry[]; total: number }> => {
    const res = await fetch(`${API_BASE}/api/admin/games?limit=${limit}&offset=${offset}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new ApiError('Failed to fetch admin games', res.status);
    const json = await res.json();
    return { data: json.data as AdminGameEntry[], total: json.total as number };
  },

  /**
   * Get paginated list of all users (admin only)
   */
  getAdminUsers: async (
    limit = 20,
    offset = 0
  ): Promise<{ data: AdminUserEntry[]; total: number }> => {
    const res = await fetch(`${API_BASE}/api/admin/users?limit=${limit}&offset=${offset}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new ApiError('Failed to fetch admin users', res.status);
    const json = await res.json();
    return { data: json.data as AdminUserEntry[], total: json.total as number };
  },

  /**
   * Change a user's role (admin only)
   */
  setAdminUserRole: async (userId: number, role: 'user' | 'admin'): Promise<void> => {
    const csrfToken = await getOrFetchCsrfToken();
    const res = await fetch(`${API_BASE}/api/admin/users/${userId}/role`, {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) throw new ApiError('Failed to update user role', res.status);
  },

  /**
   * Edit a user's fields (admin only)
   */
  editAdminUser: async (userId: number, body: AdminEditUserBody): Promise<void> => {
    const csrfToken = await getOrFetchCsrfToken();
    const res = await fetch(`${API_BASE}/api/admin/users/${userId}`, {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new ApiError(json.error ?? 'Failed to edit user', res.status);
    }
  },

  /**
   * Delete a user account (admin only)
   */
  deleteAdminUser: async (userId: number): Promise<void> => {
    const csrfToken = await getOrFetchCsrfToken();
    const res = await fetch(`${API_BASE}/api/admin/users/${userId}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
      },
    });
    if (!res.ok) throw new ApiError('Failed to delete user', res.status);
  },
};
