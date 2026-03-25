import { z } from 'zod';

/**
 * Session JTI parameter schema (for DELETE /api/sessions/:jti)
 */
export const sessionJtiParamSchema = z.object({
  jti: z.string().min(1, 'JTI is required'),
});

export type SessionJtiParam = z.infer<typeof sessionJtiParamSchema>;

/**
 * Room ID parameter schema (for WebSocket /ws/game/:roomId)
 * RoomId format: 8 uppercase alphanumeric characters.
 */
export const roomIdParamSchema = z.object({
  roomId: z
    .string()
    .length(8, 'Room ID must be exactly 8 characters')
    .regex(/^[A-Z0-9]+$/, 'Room ID must contain only uppercase letters and numbers'),
});

export type RoomIdParam = z.infer<typeof roomIdParamSchema>;
