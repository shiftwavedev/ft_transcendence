/**
 * @brief WebSocket event types and payloads for game communication
 * @since 1.0.0
 * @security All payloads must be validated server-side
 */

// Types des événements (enum pour type safety)
// export enum GameEvent {
//   // Client → Server
//   PLAYER_MOVE = 'player:move',
//   PLAYER_READY = 'player:ready',
//   GAME_START = 'game:start',

//   // Server → Client
//   GAME_STATE = 'game:state',
//   GAME_OVER = 'game:over',
//   PLAYER_JOINED = 'player:joined',
//   PLAYER_LEFT = 'player:left',
//   ERROR = 'error',
// }

// // Payloads typés (partageable avec frontend via shared/)
// export interface PlayerMovePayload {
//   paddleId: number;
//   direction: -1 | 0 | 1;
// }

// export interface GameStatePayload {
//   paddle1: { x: number; y: number; width: number; height: number };
//   paddle2: { x: number; y: number; width: number; height: number };
//   ball: { x: number; y: number; radius: number; vx: number; vy: number };
//   score: { paddle1: number; paddle2: number };
//   status: 'waiting' | 'playing' | 'paused' | 'finished';
// }

// export interface ErrorPayload {
//   code: string;
//   message: string;
// }

// // Map des événements (pour validation runtime)
// export const EventSchema = {
//   [GameEvent.PLAYER_MOVE]: {
//     paddleId: 'number',
//     direction: 'number',
//   },
//   [GameEvent.PLAYER_READY]: {},
// } as const;
