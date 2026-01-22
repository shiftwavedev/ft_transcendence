import { z } from 'zod';

/**
 * Chat message schema (sent via WebSocket)
 */
export const chatMessageSchema = z.object({
  id: z.number().optional(), // ID from DB (absent when sending)
  senderId: z.number(),
  senderUsername: z.string(),
  senderAvatarUrl: z.string().optional(),
  content: z.string().min(1).max(500),
  createdAt: z.number(), // Timestamp ms
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

/**
 * WebSocket message types
 */
export const wsMessageTypeSchema = z.enum([
  'chat_message', // New message
  'chat_history', // History response
  'user_joined', // User connected
  'user_left', // User disconnected
  'error', // Error message
]);
export type WsMessageType = z.infer<typeof wsMessageTypeSchema>;

/**
 * WebSocket incoming message (from client)
 */
export const wsClientMessageSchema = z.object({
  type: z.literal('chat_message'),
  content: z.string().min(1).max(500),
});
export type WsClientMessage = z.infer<typeof wsClientMessageSchema>;

/**
 * WebSocket outgoing message (from server)
 */
export const wsServerMessageSchema = z.object({
  type: wsMessageTypeSchema,
  payload: z.unknown(),
});
export type WsServerMessage = z.infer<typeof wsServerMessageSchema>;

/**
 * Chat history response (REST API)
 */
export const chatHistoryResponseSchema = z.object({
  statusCode: z.number(),
  data: z.object({
    messages: z.array(chatMessageSchema),
  }),
});
export type ChatHistoryResponse = z.infer<typeof chatHistoryResponseSchema>;
