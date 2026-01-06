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
  consentPrivacyPolicy: boolean;
}

export interface UserConsent {
  id: number;
  userId: number;
  consentGiven: boolean;
  consentDate: number;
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
  userAgent?: string | null;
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

export interface ConsentExport {
  id: number;
  consentGiven: boolean;
  consentDate: number;
}

export interface GdprExportData {
  exportedAt: string;
  userId: number;
  profile: UserProfileExport;
  sessions: SessionExport[];
  consents: ConsentExport[];
}

export interface GdprExportResponse {
  statusCode: number;
  message?: string;
  data?: GdprExportData;
  error?: string;
}
