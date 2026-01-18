import { z } from 'zod';

/**
 * Public profil schema
 */
export const publicProfileResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    id: z.number(),
    username: z.string(),
    firstname: z.string(),
    lastname: z.string(),
    email: z.string(),
    avatar: z.string().nullable(),
    avatarUrl: z.string(),
  }),
});
