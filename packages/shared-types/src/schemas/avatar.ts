import { z } from 'zod';

/**
 * Allowed image MIME types for avatar upload
 */
export const AVATAR_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

/**
 * Maximum avatar file size in bytes (2MB)
 */
export const AVATAR_MAX_SIZE_BYTES = 2 * 1024 * 1024;

/**
 * Avatar dimensions (square, in pixels)
 */
export const AVATAR_SIZE_PX = 256;

/**
 * Avatar upload response schema
 */
export const avatarUploadResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    avatar: z.string(), // Filename like "123.webp"
    avatarUrl: z.string(), // Full URL path like "/avatars/123.webp"
  }),
});

export type AvatarUploadResponse = z.infer<typeof avatarUploadResponseSchema>;

/**
 * Avatar delete response schema
 */
export const avatarDeleteResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
});

export type AvatarDeleteResponse = z.infer<typeof avatarDeleteResponseSchema>;

/**
 * Avatar URL helper schema (for responses that include avatar)
 */
export const avatarFieldSchema = z.object({
  avatar: z.string().nullable(), // Filename or null for default
  avatarUrl: z.string(), // Full URL path
});

export type AvatarField = z.infer<typeof avatarFieldSchema>;
