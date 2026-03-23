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

interface ConnectedClient {
  socket: WebSocket;
  userId: number;
  username: string;
}

// Store connected clients
const connectedClients: Map<WebSocket, ConnectedClient> = new Map();

/**
 * Broadcast message to all connected clients except the sender
 */
function broadcastToOthers(message: object, excludeSocket?: WebSocket): void {
  const data = JSON.stringify(message);
  for (const [socket] of connectedClients) {
    if (socket !== excludeSocket && socket.readyState === WS_READY_STATE.OPEN) {
      socket.send(data);
    }
  }
}

/**
 * Broadcast message to all connected clients including the sender
 */
function broadcastToAll(message: object): void {
  const data = JSON.stringify(message);
  for (const [socket] of connectedClients) {
    if (socket.readyState === WS_READY_STATE.OPEN) {
      socket.send(data);
    }
  }
}

export async function registerChatRoutes(fastify: FastifyInstance): Promise<void> {
  /** Returns the last 50 global chat messages (decrypted). */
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
        const messages = await fastify.prisma.messages.findMany({
          take: 50,
          orderBy: {
            createdAtMs: 'desc',
          },
          include: {
            sender: {
              select: {
                username: true,
                avatar: true,
              },
            },
          },
        });

        // Reverse to get chronological order (oldest first)
        const formattedMessages: ChatMessage[] = messages.reverse().map((m) => ({
          id: m.id,
          senderId: m.senderId,
          senderUsername: m.sender.username,
          senderAvatarUrl: getAvatarUrl(m.sender.avatar),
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
   * WS — Real-time global chat.
   * @incoming { content } - Message text
   * @outgoing { type: 'chat_message' | 'user_joined' | 'user_left', payload }
   */
  fastify.get('/ws/chat', { websocket: true }, async (socket: WebSocket, request) => {
    // Authenticate user from cookies
    let user: JwtPayload;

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

    // Extract user info before registering handlers to avoid non-null assertions
    const { id: userId, username } = user;

    // Register client
    connectedClients.set(socket, {
      socket,
      userId,
      username,
    });

    fastify.log.info({ userId, username }, 'User connected to chat');

    // Notify others that user joined
    broadcastToOthers(
      {
        type: 'user_joined',
        payload: { username },
      },
      socket
    );

    // Handle incoming messages
    socket.on('message', async (rawData: Buffer | ArrayBuffer | Buffer[]) => {
      try {
        const data = JSON.parse(rawData.toString());
        const parsed = wsClientMessageSchema.safeParse(data);

        if (!parsed.success) {
          socket.send(JSON.stringify({ type: 'error', payload: 'Invalid message format' }));
          return;
        }

        const { content } = parsed.data;
        const now = Date.now();

        const encryptedContent = encrypt(content);

        // Save message to database and get user avatar in a single query
        const savedMessage = await fastify.prisma.messages.create({
          data: {
            senderId: userId,
            content: encryptedContent,
            createdAtMs: now,
          },
          include: {
            sender: {
              select: {
                avatar: true,
              },
            },
          },
        });

        // Create message object
        const message: ChatMessage = {
          id: savedMessage.id,
          senderId: userId,
          senderUsername: username,
          senderAvatarUrl: getAvatarUrl(savedMessage.sender.avatar),
          content,
          createdAt: now,
        };

        // Broadcast to all clients (including sender)
        broadcastToAll({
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
        broadcastToOthers({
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
