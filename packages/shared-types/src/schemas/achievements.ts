import { z } from 'zod';

export const achievementEntrySchema = z.object({
  key: z.string(),
  name: z.string(),
  description: z.string(),
  icon: z.string(),
  unlockedAtMs: z.number().nullable(),
});

export const achievementsResponseSchema = z.object({
  statusCode: z.literal(200),
  data: z.object({
    achievements: z.array(achievementEntrySchema),
  }),
});

export type AchievementEntry = z.infer<typeof achievementEntrySchema>;
export type AchievementsResponse = z.infer<typeof achievementsResponseSchema>;
