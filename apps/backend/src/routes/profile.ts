import fs from 'fs/promises';
import path from 'path';

import type { JwtPayload, RefreshSessionInfo } from '@ft-transcendence/shared-types';
import {
  changePasswordResponseSchema,
  changePasswordSchema,
  deleteAccountSchema,
  editProfileResponseSchema,
  editProfileSchema,
  errorResponseSchema,
  profileResponseSchema,
  revokeOtherSessionsResponseSchema,
  sessionsResponseSchema,
  successResponseSchema,
} from '@ft-transcendence/shared-types';
import bcrypt from 'bcrypt';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import { type UserRecord } from '../schemas/db.js';
import { cookieBaseOptions } from '../utils/cookies.js';
import { getBcryptSaltRounds } from '../utils/env.js';

import { AVATARS_DIR, getAvatarUrl } from './avatar.js';

export async function registerProfileRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/profile',
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: profileResponseSchema,
          401: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;
      try {
        const stmt = fastify.betterSqlite3.prepare<[number], UserRecord>(
          'SELECT * FROM Users WHERE id = ?'
        );
        const profil = stmt.get(userId);

        if (!profil) {
          return reply.code(500).send({
            statusCode: 500,
            error: 'User not found',
          });
        }

        return reply.send({
          statusCode: 200,
          message: `Profil de l'utilisateur ${userId}`,
          data: {
            id: userId,
            username: (request.user as JwtPayload).username,
          },
          profil: {
            firstname: profil.firstname,
            lastname: profil.lastname,
            username: profil.username,
            email: profil.email ?? '',
            avatar: profil.avatar,
            avatarUrl: getAvatarUrl(profil.avatar),
          },
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );

  fastify.withTypeProvider<ZodTypeProvider>().put(
    '/api/edit',
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: editProfileSchema,
        response: {
          200: editProfileResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;

      try {
        const body = request.body;

        const getUserStmt = fastify.betterSqlite3.prepare<[number], UserRecord>(
          'SELECT * FROM Users WHERE id = ?'
        );
        const currentUser = getUserStmt.get(userId);

        if (!currentUser) {
          return reply.code(404).send({
            statusCode: 404,
            error: 'User not found',
          });
        }

        if (body.username || body.email) {
          const checkDuplicateStmt = fastify.betterSqlite3.prepare(
            'SELECT id FROM Users WHERE (email = ? OR username = ?) AND id != ?'
          );
          const duplicateCheck = checkDuplicateStmt.get(
            body.email ?? currentUser.email,
            body.username ?? currentUser.username,
            userId
          );

          if (duplicateCheck) {
            return reply.code(409).send({
              statusCode: 409,
              error: 'Username or email already used',
            });
          }
        }

        const updateFields: string[] = [];
        const updateValues: unknown[] = [];

        if (body.firstname !== undefined) {
          updateFields.push('firstname = ?');
          updateValues.push(body.firstname);
        }
        if (body.lastname !== undefined) {
          updateFields.push('lastname = ?');
          updateValues.push(body.lastname);
        }
        if (body.username !== undefined) {
          updateFields.push('username = ?');
          updateValues.push(body.username);
        }
        if (body.email !== undefined) {
          updateFields.push('email = ?');
          updateValues.push(body.email);
        }

        if (updateFields.length === 0) {
          return reply.send({
            statusCode: 200,
            message: 'No changes provided',
            data: {
              firstname: currentUser.firstname,
              lastname: currentUser.lastname,
              username: currentUser.username,
              email: currentUser.email,
              avatar: currentUser.avatar,
              avatarUrl: getAvatarUrl(currentUser.avatar),
            },
          });
        }

        updateValues.push(userId);
        const updateQuery = `UPDATE Users SET ${updateFields.join(', ')} WHERE id = ?`;
        const updateStmt = fastify.betterSqlite3.prepare(updateQuery);
        updateStmt.run(...updateValues);

        const getUpdatedUserStmt = fastify.betterSqlite3.prepare<[number], UserRecord>(
          'SELECT * FROM Users WHERE id = ?'
        );
        const updatedUser = getUpdatedUserStmt.get(userId);

        if (!updatedUser) {
          return reply.code(404).send({
            statusCode: 404,
            error: 'User not found after update',
          });
        }

        return reply.send({
          statusCode: 200,
          message: 'Profile updated successfully',
          data: {
            firstname: updatedUser.firstname,
            lastname: updatedUser.lastname,
            username: updatedUser.username,
            email: updatedUser.email,
            avatar: updatedUser.avatar,
            avatarUrl: getAvatarUrl(updatedUser.avatar),
          },
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );

  fastify.withTypeProvider<ZodTypeProvider>().put(
    '/api/change-password',
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: changePasswordSchema,
        response: {
          200: changePasswordResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;

      try {
        const body = request.body;

        // Password matching validation is now handled by Zod schema's .refine() method

        const getUserStmt = fastify.betterSqlite3.prepare<[number], UserRecord>(
          'SELECT * FROM Users WHERE id = ?'
        );
        const currentUser = getUserStmt.get(userId);

        if (!currentUser) {
          return reply.code(404).send({
            statusCode: 404,
            error: 'User not found',
          });
        }

        const passwordMatch = await bcrypt.compare(body.oldPassword, currentUser.password);

        if (!passwordMatch) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Current password is incorrect',
          });
        }

        const hashedPassword = await bcrypt.hash(body.newPassword, getBcryptSaltRounds());

        const updateStmt = fastify.betterSqlite3.prepare(
          'UPDATE Users SET password = ? WHERE id = ?'
        );
        updateStmt.run(hashedPassword, userId);

        return reply.send({
          statusCode: 200,
          message: 'Password changed successfully',
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );

  fastify.withTypeProvider<ZodTypeProvider>().delete(
    '/api/delete-account',
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: deleteAccountSchema,
        response: {
          200: successResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;

      try {
        const body = request.body;

        const getUserStmt = fastify.betterSqlite3.prepare<[number], UserRecord>(
          'SELECT * FROM Users WHERE id = ?'
        );
        const currentUser = getUserStmt.get(userId);

        if (!currentUser) {
          return reply.code(404).send({
            statusCode: 404,
            error: 'User not found',
          });
        }

        const passwordMatch = await bcrypt.compare(body.password, currentUser.password);

        if (!passwordMatch) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Password is incorrect',
          });
        }

        // Delete avatar file if exists
        if (currentUser.avatar) {
          const avatarPath = path.join(AVATARS_DIR, currentUser.avatar);
          try {
            await fs.unlink(avatarPath);
          } catch {
            // File might not exist, ignore error
          }
        }

        fastify.betterSqlite3.prepare('DELETE FROM RefreshSessions WHERE userId = ?').run(userId);
        fastify.betterSqlite3.prepare('DELETE FROM UserConsents WHERE userId = ?').run(userId);
        fastify.betterSqlite3.prepare('DELETE FROM Messages WHERE senderId = ?').run(userId);
        fastify.betterSqlite3
          .prepare('DELETE FROM Friendships WHERE requesterId = ? OR addresseeId = ?')
          .run(userId, userId);
        fastify.betterSqlite3.prepare('DELETE FROM Users WHERE id = ?').run(userId);

        const base = cookieBaseOptions();
        reply.clearCookie('authToken', { ...base, signed: true });
        reply.clearCookie('refreshToken', { ...base, signed: false });
        reply.clearCookie('csrfToken', {
          path: '/',
          httpOnly: false,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
        });

        return reply.send({
          statusCode: 200,
          message: 'Account deleted successfully',
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );

  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/sessions',
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: sessionsResponseSchema,
          401: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;

      try {
        const refreshToken = request.cookies.refreshToken as string | undefined;
        let currentJti: string | null = null;

        if (refreshToken) {
          try {
            const payload = (await fastify.jwt.verify(refreshToken)) as JwtPayload & {
              typ?: string;
              jti?: string;
            };
            if (payload.typ === 'refresh' && payload.jti) {
              currentJti = payload.jti;
            }
          } catch {
            currentJti = null;
          }
        }

        const now = Date.now();
        const sessions = fastify.betterSqlite3
          .prepare(
            'SELECT id, jti, createdAtMs, expiresAtMs, revokedAtMs, userAgent FROM RefreshSessions WHERE userId = ? AND revokedAtMs IS NULL AND expiresAtMs > ? ORDER BY createdAtMs DESC'
          )
          .all(userId, now) as RefreshSessionInfo[];

        const sessionsWithCurrent = sessions.map((session) => ({
          ...session,
          isCurrent: session.jti === currentJti,
        }));

        return reply.send({
          statusCode: 200,
          message: 'Sessions retrieved successfully',
          data: {
            sessions: sessionsWithCurrent,
            currentJti,
          },
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );
  fastify.withTypeProvider<ZodTypeProvider>().delete(
    '/api/sessions/others',
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: revokeOtherSessionsResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;

      try {
        const refreshToken = request.cookies.refreshToken as string | undefined;
        let currentJti: string | null = null;

        if (refreshToken) {
          try {
            const payload = (await fastify.jwt.verify(refreshToken)) as JwtPayload & {
              typ?: string;
              jti?: string;
            };
            if (payload.typ === 'refresh' && payload.jti) {
              currentJti = payload.jti;
            }
          } catch {
            currentJti = null;
          }
        }

        if (!currentJti) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Current session not found',
          });
        }

        const result = fastify.betterSqlite3
          .prepare(
            'UPDATE RefreshSessions SET revokedAtMs = ? WHERE userId = ? AND jti != ? AND revokedAtMs IS NULL'
          )
          .run(Date.now(), userId, currentJti);

        return reply.send({
          statusCode: 200,
          message: 'Other sessions revoked successfully',
          data: {
            revokedCount: result.changes,
          },
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );

  fastify.withTypeProvider<ZodTypeProvider>().delete<{ Params: { jti: string } }>(
    '/api/sessions/:jti',
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: successResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;
      const { jti } = request.params;

      try {
        const refreshToken = request.cookies.refreshToken as string | undefined;
        let currentJti: string | null = null;

        if (refreshToken) {
          try {
            const payload = (await fastify.jwt.verify(refreshToken)) as JwtPayload & {
              typ?: string;
              jti?: string;
            };
            if (payload.typ === 'refresh' && payload.jti) {
              currentJti = payload.jti;
            }
          } catch {
            currentJti = null;
          }
        }

        if (jti === currentJti) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Cannot revoke current session',
          });
        }

        const sessionCheck = fastify.betterSqlite3
          .prepare('SELECT id FROM RefreshSessions WHERE jti = ? AND userId = ? LIMIT 1')
          .get(jti, userId) as { id: number } | undefined;

        if (!sessionCheck) {
          return reply.code(404).send({
            statusCode: 404,
            error: 'Session not found',
          });
        }

        fastify.betterSqlite3
          .prepare('UPDATE RefreshSessions SET revokedAtMs = ? WHERE jti = ? AND userId = ?')
          .run(Date.now(), jti, userId);

        return reply.send({
          statusCode: 200,
          message: 'Session revoked successfully',
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );
}
