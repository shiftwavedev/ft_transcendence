import fs from 'fs/promises';
import path from 'path';

import type { JwtPayload } from '@ft-transcendence/shared-types';
import {
  avatarDeleteResponseSchema,
  avatarUploadResponseSchema,
  AVATAR_ALLOWED_MIME_TYPES,
  AVATAR_MAX_SIZE_BYTES,
  AVATAR_SIZE_PX,
  errorResponseSchema,
} from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import sharp from 'sharp';

export const AVATARS_DIR = path.join(process.cwd(), 'uploads', 'avatars');

/**
 * Magic bytes for supported image formats
 * Used to validate actual file content, not just MIME type header
 */
const IMAGE_MAGIC_BYTES: Record<string, number[][]> = {
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  'image/gif': [
    [0x47, 0x49, 0x46, 0x38, 0x37, 0x61], // GIF87a
    [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], // GIF89a
  ],
  'image/webp': [[0x52, 0x49, 0x46, 0x46]], // RIFF (WebP starts with RIFF)
};

/**
 * Validate file content matches expected image format using magic bytes
 */
function isValidImageContent(buffer: Buffer, mimeType: string): boolean {
  const signatures = IMAGE_MAGIC_BYTES[mimeType];
  if (!signatures) return false;

  return signatures.some((signature) => signature.every((byte, index) => buffer[index] === byte));
}

/**
 * @brief Get avatar URL for a user
 * @param avatar - Avatar filename or null
 * @returns Full URL path to avatar
 * @security Sanitizes filename to prevent path traversal attacks
 */
export function getAvatarUrl(avatar: string | null): string {
  if (!avatar) return '/avatars/default.webp';

  // Sanitize: only allow alphanumeric, dash, underscore, and dot
  // This prevents path traversal (../) and other injection attacks
  const sanitized = path.basename(avatar).replace(/[^a-zA-Z0-9._-]/g, '');
  return sanitized ? `/avatars/${sanitized}` : '/avatars/default.webp';
}

/**
 * @brief Register avatar-related routes
 * @param fastify - Fastify instance
 */
export async function registerAvatarRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * @route POST /api/avatar/upload
   * @desc Upload or update user avatar
   * @access Protected (requires authentication)
   * @body Multipart form data with 'avatar' file field
   * @responses
   *   200: Avatar uploaded successfully
   *   400: Invalid file format or size
   *   500: Internal server error
   */
  fastify.withTypeProvider<ZodTypeProvider>().post(
    '/api/avatar/upload',
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: avatarUploadResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          413: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;

      try {
        const data = await request.file();

        if (!data) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'No file uploaded',
            message: 'Please provide an avatar image',
          });
        }

        // Validate MIME type
        const mimeType = data.mimetype;
        if (
          !AVATAR_ALLOWED_MIME_TYPES.includes(
            mimeType as (typeof AVATAR_ALLOWED_MIME_TYPES)[number]
          )
        ) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Invalid file type',
            message: `Allowed types: ${AVATAR_ALLOWED_MIME_TYPES.join(', ')}`,
          });
        }

        // Read file buffer
        const chunks: Buffer[] = [];
        let totalSize = 0;

        for await (const chunk of data.file) {
          totalSize += chunk.length;
          if (totalSize > AVATAR_MAX_SIZE_BYTES) {
            return reply.code(413).send({
              statusCode: 413,
              error: 'File too large',
              message: `Maximum file size is ${AVATAR_MAX_SIZE_BYTES / 1024 / 1024}MB`,
            });
          }
          chunks.push(chunk);
        }

        const buffer = Buffer.concat(chunks);

        // Validate actual file content (magic bytes) - prevents MIME type spoofing
        if (!isValidImageContent(buffer, mimeType)) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Invalid file content',
            message: 'File content does not match declared image type',
          });
        }

        // Process image with sharp: resize and convert to webp
        const processedImage = await sharp(buffer)
          .resize(AVATAR_SIZE_PX, AVATAR_SIZE_PX, {
            fit: 'cover',
            position: 'center',
          })
          .webp({ quality: 80 })
          .toBuffer();

        // Get current avatar to delete old file
        const currentUser = fastify.betterSqlite3
          .prepare<[number], { avatar: string | null }>('SELECT avatar FROM Users WHERE id = ?')
          .get(userId);

        // Delete old avatar file if exists (not default)
        if (currentUser?.avatar) {
          const oldPath = path.join(AVATARS_DIR, currentUser.avatar);
          try {
            await fs.unlink(oldPath);
          } catch {
            // File might not exist, ignore error
          }
        }

        // Save new avatar
        const filename = `${userId}.webp`;
        const filepath = path.join(AVATARS_DIR, filename);
        await fs.writeFile(filepath, processedImage);

        // Update database
        fastify.betterSqlite3
          .prepare('UPDATE Users SET avatar = ? WHERE id = ?')
          .run(filename, userId);

        const avatarUrl = getAvatarUrl(filename);

        return reply.send({
          statusCode: 200,
          message: 'Avatar uploaded successfully',
          data: {
            avatar: filename,
            avatarUrl,
          },
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
          message: 'Failed to upload avatar',
        });
      }
    }
  );

  /**
   * @route DELETE /api/avatar
   * @desc Delete user avatar (revert to default)
   * @access Protected (requires authentication)
   * @responses
   *   200: Avatar deleted successfully
   *   500: Internal server error
   */
  fastify.withTypeProvider<ZodTypeProvider>().delete(
    '/api/avatar',
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: avatarDeleteResponseSchema,
          401: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;

      try {
        // Get current avatar
        const currentUser = fastify.betterSqlite3
          .prepare<[number], { avatar: string | null }>('SELECT avatar FROM Users WHERE id = ?')
          .get(userId);

        // Delete avatar file if exists
        if (currentUser?.avatar) {
          const avatarPath = path.join(AVATARS_DIR, currentUser.avatar);
          try {
            await fs.unlink(avatarPath);
          } catch {
            // File might not exist, ignore error
          }
        }

        // Update database to null (use default)
        fastify.betterSqlite3.prepare('UPDATE Users SET avatar = NULL WHERE id = ?').run(userId);

        return reply.send({
          statusCode: 200,
          message: 'Avatar deleted successfully',
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
          message: 'Failed to delete avatar',
        });
      }
    }
  );
}
