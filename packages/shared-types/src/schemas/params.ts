import { z } from 'zod';

/**
 * Session JTI parameter schema (for DELETE /api/sessions/:jti)
 */
export const sessionJtiParamSchema = z.object({
  jti: z.string().min(1, 'JTI is required'),
});

export type SessionJtiParam = z.infer<typeof sessionJtiParamSchema>;
