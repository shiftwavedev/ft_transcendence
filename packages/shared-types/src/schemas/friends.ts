import { z } from 'zod';

import { userProfileSchema } from '../types/index.js';

/**
 * Friend item schema (extends userProfileSchema with optional fields)
 */
export const friendItemSchema = userProfileSchema.extend({
  createdAtMs: z.number().optional(),
  lastSeenAtMs: z.number().nullable().optional(),
});

export type FriendItem = z.infer<typeof friendItemSchema>;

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
