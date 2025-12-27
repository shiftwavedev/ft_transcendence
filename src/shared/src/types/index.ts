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
