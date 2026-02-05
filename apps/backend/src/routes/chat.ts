import type { WebSocket } from '@fastify/websocket';
import type { JwtPayload, ChatMessage } from '@ft-transcendence/shared-types';
import {
  chatHistoryResponseSchema,
  errorResponseSchema,
  wsClientMessageSchema,
} from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import { WS_READY_STATE } from '../services/game/constants.js';
import { encrypt, decryptMessage } from '../utils/crypto.js';

import { getAvatarUrl } from './avatar.js';

interface MessageRow {
  id: number;
  senderId: number;
  content: string;
  createdAtMs: number;
  username: string;
  avatar: string | null;
}

interface ConnectedClient {
  socket: WebSocket;
  userId: number;
  username: string;
}

// Store connected clients
const connectedClients: Map<WebSocket, ConnectedClient> = new Map();

/**
 * Broadcast message to all connected clients
 */
function broadcast(message: object, excludeSocket?: WebSocket): void {
  const data = JSON.stringify(message);
  for (const [socket] of connectedClients) {
    if (socket !== excludeSocket && socket.readyState === WS_READY_STATE.OPEN) {
      socket.send(data);
    }
  }
}

/**
 * Broadcast to all including sender
 */
function broadcastAll(message: object): void {
  const data = JSON.stringify(message);
  for (const [socket] of connectedClients) {
    if (socket.readyState === WS_READY_STATE.OPEN) {
      socket.send(data);
    }
  }
}

export async function registerChatRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * GET /api/chat/history - Get recent chat messages
   */
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/chat/history',
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: chatHistoryResponseSchema,
          401: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (_, reply) => {
      try {
        const messages = fastify.betterSqlite3
          .prepare(
            `
            SELECT m.id, m.senderId, m.content, m.createdAtMs, u.username, u.avatar
            FROM Messages m
            JOIN Users u ON m.senderId = u.id
            ORDER BY m.createdAtMs DESC
            LIMIT 50
          `
          )
          .all() as MessageRow[];

        // Reverse to get chronological order (oldest first)
        const formattedMessages: ChatMessage[] = messages.reverse().map((m) => ({
          id: m.id,
          senderId: m.senderId,
          senderUsername: m.username,
          senderAvatarUrl: getAvatarUrl(m.avatar),
          content: decryptMessage(m.content),
          createdAt: m.createdAtMs,
        }));

        return reply.send({
          statusCode: 200,
          data: {
            messages: formattedMessages,
          },
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );

  /**
   * WebSocket /ws/chat - Real-time chat connection
   */
  fastify.get('/ws/chat', { websocket: true }, async (socket: WebSocket, request) => {
    // Authenticate user from cookies
    let user: JwtPayload | null = null;

    try {
      const authToken = request.cookies.authToken;
      if (!authToken) {
        socket.send(JSON.stringify({ type: 'error', payload: 'Unauthorized' }));
        socket.close();
        return;
      }

      // Verify JWT (unsigned cookie value is the token)
      const cookieValue = fastify.unsignCookie(authToken);
      if (!cookieValue.valid || !cookieValue.value) {
        socket.send(JSON.stringify({ type: 'error', payload: 'Invalid token' }));
        socket.close();
        return;
      }

      const payload = fastify.jwt.verify(cookieValue.value) as JwtPayload;
      if (payload.typ !== 'access') {
        socket.send(JSON.stringify({ type: 'error', payload: 'Invalid token type' }));
        socket.close();
        return;
      }

      user = payload;
    } catch (error) {
      fastify.log.error(error);
      socket.send(JSON.stringify({ type: 'error', payload: 'Authentication failed' }));
      socket.close();
      return;
    }

    // Register client
    connectedClients.set(socket, {
      socket,
      userId: user.id,
      username: user.username,
    });

    fastify.log.info({ userId: user.id, username: user.username }, 'User connected to chat');

    // Notify others that user joined
    broadcast(
      {
        type: 'user_joined',
        payload: { username: user.username },
      },
      socket
    );

    // Handle incoming messages
    socket.on('message', async (rawData: Buffer | ArrayBuffer | Buffer[]) => {
      // console.log('📩 Raw message received:', rawData.toString()); // ← AÑADIR
      try {
        const data = JSON.parse(rawData.toString());
        // console.log('📩 Parsed message:', data); // ← AÑADIR
        const parsed = wsClientMessageSchema.safeParse(data);

        if (!parsed.success) {
          // console.log('❌ Validation failed:', parsed.error); // ← AÑADIR
          socket.send(JSON.stringify({ type: 'error', payload: 'Invalid message format' }));
          return;
        }

        const { content } = parsed.data;
        const now = Date.now();

        const encryptedContent = encrypt(content);

        // Save message to database
        const result = fastify.betterSqlite3
          .prepare('INSERT INTO Messages (senderId, content, createdAtMs) VALUES (?, ?, ?)')
          .run(user!.id, encryptedContent, now);

        // Get user avatar
        const userRow = fastify.betterSqlite3
          .prepare('SELECT avatar FROM Users WHERE id = ?')
          .get(user!.id) as { avatar: string | null } | undefined;

        // Create message object
        const message: ChatMessage = {
          id: result.lastInsertRowid as number,
          senderId: user!.id,
          senderUsername: user!.username,
          senderAvatarUrl: getAvatarUrl(userRow?.avatar ?? null),
          content,
          createdAt: now,
        };

        // Broadcast to all clients (including sender)
        broadcastAll({
          type: 'chat_message',
          payload: message,
        });
      } catch (error) {
        fastify.log.error(error);
        socket.send(JSON.stringify({ type: 'error', payload: 'Failed to process message' }));
      }
    });

    // Handle disconnect
    socket.on('close', (): void => {
      const client = connectedClients.get(socket);
      if (client) {
        fastify.log.info(
          { userId: client.userId, username: client.username },
          'User disconnected from chat'
        );
        connectedClients.delete(socket);

        // Notify others that user left
        broadcast({
          type: 'user_left',
          payload: { username: client.username },
        });
      }
    });

    // Handle errors
    socket.on('error', (error: Error): void => {
      fastify.log.error(error, 'WebSocket error');
      connectedClients.delete(socket);
    });
  });
}
