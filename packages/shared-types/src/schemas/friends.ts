import { z } from 'zod';

import { userProfileSchema } from '../types/index.js';

/**
 * Avatar upload response schema
 */
export const friendsListResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    friendslist: z.array(userProfileSchema),
  }),
});
