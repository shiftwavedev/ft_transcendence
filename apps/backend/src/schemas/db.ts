/**
 * @file Database schema types
 *
 * @deprecated Import from '../db/types.js' instead.
 * This file is kept for backward compatibility.
 */

import { z } from 'zod';

// Re-export types from the new db module
export type { UserRow as UserRecord } from '../db/types.js';

/**
 * User record as stored in the database.
 * NOTE: This includes the password hash and should NEVER be exposed to the frontend.
 *
 * @deprecated Use UserRow from '../db/types.js' instead.
 */
export const userRecordSchema = z.object({
  id: z.number(),
  firstname: z.string(),
  lastname: z.string(),
  username: z.string(),
  password: z.string(),
  email: z.string(),
  avatar: z.string().nullable(),
});
