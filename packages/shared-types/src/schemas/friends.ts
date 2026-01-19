import { z } from 'zod';

import { userProfileSchema } from '../types/index.js';

/**
 * Friend item schema (extends userProfileSchema with optional fields)
 */
const friendItemSchema = userProfileSchema.extend({
  createdAtMs: z.number().optional(),
});

/**
 * Friends list response schema
 * Avatar upload response schema
 */
export const friendsListResponseSchema = z.object({
  statusCode: z.number(),
  message: z.string(),
  data: z.object({
    friendslist: z.array(friendItemSchema),
  }),
});
