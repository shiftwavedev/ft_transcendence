import type { GameState } from '@ft-transcendence/shared-types';
import { useCallback, useEffect, useRef, useState } from 'react';

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

interface UseGameRoomReturn {
  gameState: GameState | null;
  sendMove: (row: number, col: number) => void;
  leaveRoom: () => void;
  status: ConnectionStatus;
  error: string | null;
  playerIndex: number;
}

interface UseGameRoomOptions {
  roomId: string;
  enabled?: boolean;
}

/**
 * Hook for managing WebSocket game room connection
 */
export function useGameRoom(options: UseGameRoomOptions): UseGameRoomReturn {
  const { roomId, enabled = true } = options;
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [error, setError] = useState<string | null>(null);
  const [playerIndex, setPlayerIndex] = useState<number>(-1);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);

  // Connect to WebSocket
  const connect = useCallback(() => {
    if (!enabled || !roomId) {
      return;
    }

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setStatus('connecting');
    setError(null);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/game/${roomId}`;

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
          case 'room_joined':
            setGameState(data.payload.state);
            setPlayerIndex(data.payload.playerIndex);
            // Store room name in sessionStorage so it can be displayed in the UI
            if (data.payload.roomName) {
              sessionStorage.setItem('roomName', data.payload.roomName);
            }
            break;

          case 'player_joined':
            // Update game state when a new player joins
            setGameState(data.payload.state);
            break;

          case 'player_left':
            if (data.payload.state) {
              setGameState(data.payload.state);
            }
            break;

          case 'game_start':
            setGameState(data.payload.state);
            break;

          case 'game_update':
            setGameState(data.payload.state);
            break;

          case 'game_end':
            setGameState(data.payload.state);
            break;

          case 'error':
            setError(data.payload.message);
            break;

          default:
            break;
        }
      } catch {
        // Ignore malformed messages
      }
    };

    socket.onclose = (event) => {
      setStatus('disconnected');
      socketRef.current = null;

      // Only auto-reconnect if it was not a normal closure (code 1000) or auth error (code 1008)
      if (event.code !== 1000 && event.code !== 1008) {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
        reconnectAttemptsRef.current += 1;
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, delay);
      }
    };

    socket.onerror = () => {
      setStatus('error');
      setError('Connection error');
    };
  }, [roomId, enabled]);

  // Send move
  const sendMove = useCallback(
    (row: number, col: number) => {
      if (!gameState) {
        return;
      }

      if (gameState.status !== 'playing') {
        return;
      }

      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: 'move',
            payload: { row, col },
          })
        );
      }
    },
    [gameState]
  );

  // Leave room
  const leaveRoom = useCallback(() => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'leave',
        })
      );
      socketRef.current.close();
    }
  }, []);

  // Connect on mount, cleanup on unmount
  useEffect(() => {
    if (!enabled || !roomId) {
      return;
    }

    // Prevent multiple connections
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
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.close(1000, 'Component unmounting');
      }
    };
  }, [enabled, roomId]);

  return {
    gameState,
    sendMove,
    leaveRoom,
    status,
    error,
    playerIndex,
  };
}
