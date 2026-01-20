import type { ChatMessage } from '@ft-transcendence/shared-types';
import { useCallback, useEffect, useRef, useState } from 'react';

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

interface UseChatReturn {
  messages: ChatMessage[];
  sendMessage: (content: string) => void;
  status: ConnectionStatus;
  error: string | null;
}

/**
 * Hook for managing WebSocket chat connection
 */
export function useChat(): UseChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load initial history
  const loadHistory = useCallback(async () => {
    try {
      const response = await fetch('/api/chat/history', {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setMessages(data.data.messages);
      }
    } catch (err) {
      console.error('Failed to load chat history:', err);
    }
  }, []);

  // Connect to WebSocket
  const connect = useCallback(() => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setStatus('connecting');
    setError(null);

    // Determine WebSocket URL
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/chat`;

    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      setStatus('connected');
      setError(null);
      loadHistory();
    };

    socket.onmessage = (event) => {
      console.log('📥 Message received from server:', event.data); // ← AÑADIR

      try {
        const data = JSON.parse(event.data);
        console.log('📥 Parsed server message:', data); // ← AÑADIR

        switch (data.type) {
          case 'chat_message':
            setMessages((prev) => {
              const msg = data.payload as ChatMessage;
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
            break;
          case 'user_joined':
            // Optional: show notification
            console.log(`${data.payload.username} joined the chat`);
            break;
          case 'user_left':
            // Optional: show notification
            console.log(`${data.payload.username} left the chat`);
            break;
          case 'error':
            setError(data.payload);
            break;
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    };

    socket.onclose = () => {
      setStatus('disconnected');
      socketRef.current = null;

      // Auto-reconnect after 3 seconds
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, 3000);
    };

    socket.onerror = () => {
      setStatus('error');
      setError('Connection error');
    };
  }, [loadHistory]);

  // Send message
  const sendMessage = useCallback((content: string) => {
    console.log('🚀 Sending message:', content); // ← AÑADIR
    console.log('🔌 Socket state:', socketRef.current?.readyState); // ← AÑADIR

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'chat_message',
          content,
        })
      );
    } else {
      console.log('❌ Socket not open, state:', socketRef.current?.readyState); // ← AÑADIR
    }
  }, []);

  // Connect on mount, cleanup on unmount
  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketRef.current) {
        console.log('🔌 Closing WebSocket connection'); // ← AÑADIR
      }
    };
  }, [connect]);

  return {
    messages,
    sendMessage,
    status,
    error,
  };
}
