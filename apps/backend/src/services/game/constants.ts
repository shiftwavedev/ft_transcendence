/**
 * WebSocket ready states
 * Using native WebSocket constants instead of magic numbers
 */
export const WS_READY_STATE = {
  CONNECTING: 0,
  OPEN: 1,
  CLOSING: 2,
  CLOSED: 3,
} as const;

/**
 * WebSocket close codes
 * @see https://developer.mozilla.org/en-US/docs/Web/API/CloseEvent/code
 */
export const WS_CLOSE_CODE = {
  NORMAL: 1000,
  GOING_AWAY: 1001,
  PROTOCOL_ERROR: 1002,
} as const;

/**
 * Game timing configuration
 */
export const GAME_TIMING = {
  ROUND_DELAY_MS: 3000,
  HEARTBEAT_INTERVAL_MS: 30000,
} as const;

/**
 * Game rules configuration
 */
export const GAME_RULES = {
  BO3_WIN_THRESHOLD: 2,
  MAX_BOARD_INDEX: 2, // For 3x3 board (0-2 indices)
} as const;

/**
 * Board configuration by game mode
 */
export const BOARD_CONFIG = {
  TWO_PLAYER: {
    SIZE: 3,
    WIN_CONDITION: 3,
    PLAYER_COUNT: 2,
  },
  THREE_PLAYER: {
    SIZE: 4,
    WIN_CONDITION: 3,
    PLAYER_COUNT: 3,
  },
} as const;
