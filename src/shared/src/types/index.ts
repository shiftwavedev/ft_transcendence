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
