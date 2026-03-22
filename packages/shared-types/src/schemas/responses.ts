import { z } from 'zod';

/**
 * Generic API response wrapper
 */
export const apiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    statusCode: z.number(),
    message: z.string().optional(),
    data: dataSchema.optional(),
  });

/**
 * Login response schema
 */
export const loginResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    username: z.string(),
  }),
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;

/**
 * Register response schema
 */
export const registerResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    firstname: z.string(),
    lastname: z.string(),
    username: z.string(),
    email: z.string(),
  }),
  saveId: z.number(),
});

export type RegisterResponse = z.infer<typeof registerResponseSchema>;

/**
 * Profile response schema (GET /api/profile)
 *
 * @remarks Backend returns a split structure for historical reasons:
 * - `data`: Contains minimal user identification (id, username)
 * - `profil`: Contains full user profile details (firstname, lastname, username, email)
 *
 * Frontend should merge these into a single UserProfile object using mapToUserProfile helper.
 *
 * @see UserProfile type for the merged structure
 * @see mapToUserProfile in frontend/lib/api.ts for the transformation logic
 */
export const profileResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    id: z.number(),
    username: z.string(),
  }),
  profil: z.object({
    firstname: z.string(),
    lastname: z.string(),
    username: z.string(),
    email: z.string(),
    avatar: z.string().nullable(),
    avatarUrl: z.string(),
    role: z.string(),
    language: z.string(),
  }),
});

export type ProfileResponse = z.infer<typeof profileResponseSchema>;

/**
 * Edit profile response schema (PUT /api/edit)
 *
 * @remarks This response only contains updated profile fields, not the user id.
 * The frontend merges the id from the request context to create a complete UserProfile.
 */
export const editProfileResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    firstname: z.string(),
    lastname: z.string(),
    username: z.string(),
    email: z.string(),
    avatar: z.string().nullable(),
    avatarUrl: z.string(),
    language: z.string(),
  }),
});

export type EditProfileResponse = z.infer<typeof editProfileResponseSchema>;

/**
 * Change password response schema (PUT /api/change-password)
 */
export const changePasswordResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
});

export type ChangePasswordResponse = z.infer<typeof changePasswordResponseSchema>;

/**
 * Sessions response schema (GET /api/sessions)
 */
export const sessionsResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    sessions: z.array(
      z.object({
        id: z.number(),
        jti: z.string(),
        createdAtMs: z.number(),
        expiresAtMs: z.number(),
        revokedAtMs: z.number().nullable(),
        userAgent: z.string().nullable().optional(),
        isCurrent: z.boolean().optional(),
      })
    ),
    currentJti: z.string().nullable(),
  }),
});

export type SessionsResponse = z.infer<typeof sessionsResponseSchema>;

/**
 * GDPR export response schema (GET /api/gdpr/export)
 */
export const gdprExportResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    exportedAt: z.string(),
    userId: z.number(),
    profile: z.object({
      id: z.number(),
      firstname: z.string(),
      lastname: z.string(),
      username: z.string(),
      email: z.string(),
      avatar: z.string().nullable(),
      createdAt: z.number().optional(),
    }),
    sessions: z.array(
      z.object({
        id: z.number(),
        createdAtMs: z.number(),
        expiresAtMs: z.number(),
        revokedAtMs: z.number().nullable(),
        isActive: z.boolean(),
      })
    ),
    friends: z.array(
      z.object({
        username: z.string(),
      })
    ),
    messages: z.array(
      z.object({
        message: z.string(),
        createdAtMs: z.number(),
      })
    ),
    consents: z.array(
      z.object({
        id: z.number(),
        consentGiven: z.boolean(),
        consentDate: z.number(),
      })
    ),
  }),
});

export type GdprExportResponse = z.infer<typeof gdprExportResponseSchema>;

/**
 * Standard success response (for actions without data)
 */
export const successResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
});

export type SuccessResponse = z.infer<typeof successResponseSchema>;

/**
 * Revoke other sessions response schema (DELETE /api/sessions/others)
 */
export const revokeOtherSessionsResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    revokedCount: z.number(),
  }),
});

export type RevokeOtherSessionsResponse = z.infer<typeof revokeOtherSessionsResponseSchema>;
