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

export interface FormulaireInfos {
  name: string;
  email: string;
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
