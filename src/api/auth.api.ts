import { apiClient } from "./client";
import type {
  ApiResponse,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RefreshTokenRequest,
} from "@/types";

const BASE = "/auth";

export const authApi = {
  login: (body: LoginRequest) =>
    apiClient.post<ApiResponse<AuthResponse>>(`${BASE}/login`, body).then((r) => r.data),

  register: (body: RegisterRequest) =>
    apiClient.post<ApiResponse<AuthResponse>>(`${BASE}/register`, body).then((r) => r.data),

  refresh: (body: RefreshTokenRequest) =>
    apiClient.post<ApiResponse<AuthResponse>>(`${BASE}/refresh`, body).then((r) => r.data),

  logout: () =>
    apiClient.post<ApiResponse<null>>(`${BASE}/logout`).then((r) => r.data),

  forgotPassword: (email: string) =>
    apiClient.post<ApiResponse<null>>(`${BASE}/forgot-password`, { email }).then((r) => r.data),

  resetPassword: (token: string, newPassword: string) =>
    apiClient.post<ApiResponse<null>>(`${BASE}/reset-password`, { token, newPassword }).then((r) => r.data),
};
