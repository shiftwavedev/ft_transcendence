export interface ApiResponse<T = unknown> {
  statusCode: number;
  message?: string;
  data?: T;
  error?: string;
}

export interface HelloResponse {
  statusCode: number;
  message: string;
}

export interface RegisterInfos {
  firstname: string;
  lastname: string;
  username: string;
  password: string;
  email?: string;
}

export interface LoginInfos {
  username: string;
  password: string;
}

export interface JwtPayload {
  id: number;
  username: string;
  typ?: 'access' | 'refresh';
  jti?: string;
  iat?: number;
  exp?: number;
}

export interface ProfilInfos {
  firstname: string;
  lastname: string;
  username: string;
  email?: string;
}

export interface EditProfileRequest {
  firstname?: string;
  lastname?: string;
  username?: string;
  email?: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
  newPasswordConfirm: string;
}

export interface DeleteAccountRequest {
  password: string;
}

export interface AnonymizeRequest {
  confirm: boolean;
}

export interface RefreshSessionInfo {
  id: number;
  jti: string;
  createdAtMs: number;
  expiresAtMs: number;
  revokedAtMs: number | null;
  isCurrent?: boolean;
}

export interface ViewDataResponse {
  user: {
    id: number;
    firstname: string;
    lastname: string;
    username: string;
    email: string;
  };
  refreshSessions: RefreshSessionInfo[];
}

export interface SessionsResponse {
  statusCode: number;
  message?: string;
  data?: {
    sessions: RefreshSessionInfo[];
    currentJti: string | null;
  };
  error?: string;
}

export interface UserProfileExport {
  id: number;
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  createdAt?: number;
}

export interface SessionExport {
  id: number;
  createdAtMs: number;
  expiresAtMs: number;
  revokedAtMs: number | null;
  isActive: boolean;
}

export interface GdprExportData {
  exportedAt: string;
  userId: number;
  profile: UserProfileExport;
  sessions: SessionExport[];
}

export interface GdprExportResponse {
  statusCode: number;
  message?: string;
  data?: GdprExportData;
  error?: string;
}

export interface GameState {
  ball: Ball;
  paddle1: Paddle;
  paddle2: Paddle;
  score: Score;
  status: 'waiting' | 'running' | 'paused' | 'finished';
}

export interface Ball {
  x: number;
  y: number;
  radius: number;
  vx: number; // velocity X
  vy: number; // velocity Y
}

export interface Paddle {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Score {
  paddle1: number;
  paddle2: number;
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface CollisionInfo {
  collided: boolean;
  normal: {
    x: number;
    y: number;
  };
  point: {
    x: number;
    y: number;
  };
}

export enum GameEvent {
  // Client → Server
  PLAYER_MOVE = 'player:move',
  PLAYER_READY = 'player:ready',
  GAME_START = 'game:start',
  PLAYER_QUEUE = 'player:queue',

  // Server → Client
  GAME_STATE = 'game:state',
  GAME_OVER = 'game:over',
  GAME_STARTED = 'game:started',
  PLAYER_JOINED = 'player:joined',
  PLAYER_LEFT = 'player:left',
  QUEUE_JOINED = 'queue:joined',
  MATCH_FOUND = 'match:found',
  ERROR = 'error',
}

export interface PlayerMovePayload {
  paddleId: number;
  direction: -1 | 0 | 1;
}

// Map des événements (pour validation runtime)
export const EventSchema = {
  [GameEvent.PLAYER_MOVE]: {
    paddleId: 'number',
    direction: 'number',
  },
  [GameEvent.PLAYER_READY]: {},
} as const;
