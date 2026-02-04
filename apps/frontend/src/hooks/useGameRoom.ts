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
      console.log('🎮 Connected to game room:', roomId);
      setStatus('connected');
      setError(null);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('📨 Received message:', data);

        switch (data.type) {
          case 'room_joined':
            console.log('✅ Joined room with state:', data.payload.state);
            setGameState(data.payload.state);
            setPlayerIndex(data.payload.playerIndex);
            // Store room name in sessionStorage so it can be displayed in the UI
            if (data.payload.roomName) {
              sessionStorage.setItem('roomName', data.payload.roomName);
            }
            break;

          case 'player_joined':
            console.log('👤 Player joined:', data.payload.username);
            // Update game state when a new player joins
            setGameState(data.payload.state);
            break;

          case 'player_left':
            console.log('👋 Player left:', data.payload.username);
            if (data.payload.state) {
              setGameState(data.payload.state);
            }
            break;

          case 'game_start':
            console.log('🎮 Game started!');
            setGameState(data.payload.state);
            break;

          case 'game_update':
            console.log('🔄 Game state updated');
            setGameState(data.payload.state);
            break;

          case 'game_end':
            console.log('🏁 Game ended!');
            setGameState(data.payload.state);
            break;

          case 'error':
            setError(data.payload.message);
            break;

          default:
            console.warn('Unknown message type:', data.type);
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    };

    socket.onclose = (event) => {
      console.log('🔌 Disconnected from game room', { code: event.code, reason: event.reason });
      setStatus('disconnected');
      socketRef.current = null;

      // Only auto-reconnect if it was not a normal closure (code 1000) or auth error (code 1008)
      if (event.code !== 1000 && event.code !== 1008) {
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('🔄 Attempting to reconnect...');
          connect();
        }, 3000);
      }
    };

    socket.onerror = (err) => {
      console.error('❌ WebSocket error:', err);
      setStatus('error');
      setError('Connection error');
    };
  }, [roomId, enabled]);

  // Send move
  const sendMove = useCallback((row: number, col: number) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      console.log('🎯 Sending move:', { row, col });
      socketRef.current.send(
        JSON.stringify({
          type: 'move',
          payload: { row, col },
        })
      );
    } else {
      console.warn('Cannot send move: socket not open');
    }
  }, []);

  // Leave room
  const leaveRoom = useCallback(() => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      console.log('👋 Leaving room');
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
        console.log('🧹 Cleaning up WebSocket connection');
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
