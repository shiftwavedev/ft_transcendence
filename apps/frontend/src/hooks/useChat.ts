import type { ChatMessage } from '@ft-transcendence/shared-types';
import { useCallback, useEffect, useRef, useState } from 'react';

import { WS_RECONNECT_BASE_MS, WS_RECONNECT_MAX_MS } from '../constants/websocket';

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

interface UseChatReturn {
  messages: ChatMessage[];
  sendMessage: (content: string) => void;
  status: ConnectionStatus;
  error: string | null;
}

interface UseChatOptions {
  isAuthenticated?: boolean;
}

/**
 * Hook for managing WebSocket chat connection
 */
export function useChat(options: UseChatOptions = {}): UseChatReturn {
  const { isAuthenticated = false } = options;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);

  // Load initial history
  const loadHistory = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const response = await fetch('/api/chat/history', {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setMessages(data.data.messages);
      }
    } catch {
      // History load failure is non-fatal; chat still connects
    }
  }, [isAuthenticated]);

  // Connect to WebSocket
  const connect = useCallback(() => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setStatus('connecting');
    setError(null);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/chat`;

    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      setStatus('connected');
      setError(null);
      reconnectAttemptsRef.current = 0;
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case 'chat_message':
            setMessages((prev) => {
              const msg = data.payload as ChatMessage;
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
            break;
          case 'user_joined':
            break;
          case 'user_left':
            break;
          case 'error':
            setError(data.payload);
            break;
        }
      } catch {
        // Ignore malformed messages
      }
    };

    socket.onclose = () => {
      setStatus('disconnected');
      socketRef.current = null;

      const delay = Math.min(
        WS_RECONNECT_BASE_MS * Math.pow(2, reconnectAttemptsRef.current),
        WS_RECONNECT_MAX_MS
      );
      reconnectAttemptsRef.current += 1;
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, delay);
    };

    socket.onerror = () => {
      setStatus('error');
      setError('Connection error');
    };
  }, [loadHistory]);

  // Send message
  const sendMessage = useCallback((content: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'chat_message',
          content,
        })
      );
    }
  }, []);

  // Load history on mount
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Connect on mount, cleanup on unmount
  useEffect(() => {
    if (!isAuthenticated) return;

    if (
      socketRef.current?.readyState === WebSocket.OPEN ||
      socketRef.current?.readyState === WebSocket.CONNECTING
    ) {
      return;
    }

    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [isAuthenticated, connect]);

  return {
    messages,
    sendMessage,
    status,
    error,
  };
}
