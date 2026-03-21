import { errorResponseSchema } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { ACHIEVEMENTS } from '../services/achievements.js';

const achievementEntrySchema = z.object({
  key: z.string(),
  name: z.string(),
  description: z.string(),
  icon: z.string(),
  unlockedAtMs: z.number().nullable(),
});

const achievementsResponseSchema = z.object({
  statusCode: z.literal(200),
  data: z.object({
    achievements: z.array(achievementEntrySchema),
  }),
});

export async function registerAchievementsRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * @route GET /api/achievements/:userId
   * @desc Get all achievements for a user (unlocked + locked)
   * @access Authenticated
   */
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/achievements/:userId',
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: z.object({ userId: z.string() }),
        response: {
          200: achievementsResponseSchema,
          400: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = parseInt(request.params.userId);
      if (isNaN(userId)) {
        return reply.code(400).send({ statusCode: 400, error: 'Invalid userId' });
      }

      try {
        const unlocked = await fastify.prisma.userAchievements.findMany({
          where: { userId },
          select: { achievementKey: true, unlockedAtMs: true },
        });

        const unlockedMap = new Map(unlocked.map((a) => [a.achievementKey, a.unlockedAtMs]));

        const achievements = ACHIEVEMENTS.map((def) => ({
          key: def.key,
          name: def.name,
          description: def.description,
          icon: def.icon,
          unlockedAtMs: unlockedMap.get(def.key) ?? null,
        }));

        return reply.send({
          statusCode: 200,
          data: { achievements },
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ statusCode: 500, error: 'Internal server error' });
      }
    }
  );
}
