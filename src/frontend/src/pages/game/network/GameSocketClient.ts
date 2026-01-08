import type { GameState } from '../canvas/types';

/**
 * @brief WebSocket client for multiplayer game
 * @since 0.1.0
 * @security Always validate incoming messages, use WSS in production
 */
export class GameSocketClient {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // ms

  private onStateUpdateCallback: ((state: GameState) => void) | null = null;
  private onGameStartCallback: (() => void) | null = null;
  private onGameEndCallback: ((state: GameState) => void) | null = null;

  /**
   * @brief Initialize WebSocket client
   * @param url WebSocket server URL (default: wss://localhost:8000/game)
   */
  constructor(url?: string) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname;
    const port = import.meta.env.VITE_WS_PORT || '8000';
    this.url = url || `${protocol}//${host}:${port}/game`;
  }

  /**
   * @brief Connect to WebSocket server
   * @throws Error if connection fails after max attempts
   */
  connect(): void {
    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        console.log('[GameSocket] Connected to server');
        this.reconnectAttempts = 0;

        // Send JWT token for authentication
        const token = this.getAuthToken();
        if (token) {
          this.send({ type: 'auth', token });
        }
      };

      this.ws.onmessage = (event) => {
        this.handleMessage(event.data);
      };

      this.ws.onerror = (error) => {
        console.error('[GameSocket] Error:', error);
      };

      this.ws.onclose = () => {
        console.log('[GameSocket] Disconnected');
        this.attemptReconnect();
      };
    } catch (error) {
      console.error('[GameSocket] Connection error:', error);
      this.attemptReconnect();
    }
  }

  /**
   * @brief Attempt to reconnect with exponential backoff
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[GameSocket] Max reconnect attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(
      `[GameSocket] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`
    );

    setTimeout(() => {
      this.connect();
    }, delay);
  }

  /**
   * @brief Handle incoming WebSocket message
   * @param data Raw message data
   * @security Validate message schema before processing
   */
  private handleMessage(data: string): void {
    try {
      const message = JSON.parse(data) as { type: string; payload?: unknown };

      switch (message.type) {
        case 'game:state':
          if (this.onStateUpdateCallback && this.isValidGameState(message.payload)) {
            this.onStateUpdateCallback(message.payload as GameState);
          }
          break;

        case 'game:start':
          if (this.onGameStartCallback) {
            this.onGameStartCallback();
          }
          break;

        case 'game:end':
          if (this.onGameEndCallback && this.isValidGameState(message.payload)) {
            this.onGameEndCallback(message.payload as GameState);
          }
          break;

        case 'error':
          console.error('[GameSocket] Server error:', message.payload);
          break;

        default:
          console.warn('[GameSocket] Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('[GameSocket] Failed to parse message:', error);
    }
  }

  /**
   * @brief Validate game state schema
   * @param payload Payload to validate
   * @returns True if valid
   * @security Always validate incoming data
   */
  private isValidGameState(payload: unknown): boolean {
    if (!payload || typeof payload !== 'object') return false;

    const state = payload as Record<string, unknown>;

    return (
      typeof state.ball === 'object' &&
      typeof state.paddle1 === 'object' &&
      typeof state.paddle2 === 'object' &&
      typeof state.score === 'object' &&
      typeof state.status === 'string'
    );
  }

  /**
   * @brief Send input to server
   * @param inputState Current input state
   */
  sendInput(inputState: { up1: boolean; down1: boolean; up2: boolean; down2: boolean }): void {
    this.send({
      type: 'input',
      payload: inputState,
    });
  }

  /**
   * @brief Send generic message to server
   * @param message Message object
   */
  private send(message: { type: string; payload?: unknown; token?: string }): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('[GameSocket] Cannot send message: not connected');
    }
  }

  /**
   * @brief Get JWT auth token from cookie
   * @returns JWT token or null
   */
  private getAuthToken(): string | null {
    const cookies = document.cookie.split(';');
    const authCookie = cookies.find((c) => c.trim().startsWith('authToken='));
    return authCookie ? authCookie.split('=')[1] : null;
  }

  /**
   * @brief Register callback for game state updates
   * @param callback Callback function
   */
  onGameStateUpdate(callback: (state: GameState) => void): void {
    this.onStateUpdateCallback = callback;
  }

  /**
   * @brief Register callback for game start
   * @param callback Callback function
   */
  onGameStart(callback: () => void): void {
    this.onGameStartCallback = callback;
  }

  /**
   * @brief Register callback for game end
   * @param callback Callback function
   */
  onGameEnd(callback: (state: GameState) => void): void {
    this.onGameEndCallback = callback;
  }

  /**
   * @brief Disconnect from server
   */
  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
