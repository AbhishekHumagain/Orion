import { apiClient } from "./client";
import type {
  ApiResponse,
  PaginatedResponse,
  User,
  UserProfile,
  UpdateProfileRequest,
  ChangePasswordRequest,
  PaginationParams,
} from "@/types";

const BASE = "/users";

export const userApi = {
  getMe: () =>
    apiClient.get<ApiResponse<UserProfile>>(`${BASE}/me`).then((r) => r.data),

  updateProfile: (body: UpdateProfileRequest) =>
    apiClient.put<ApiResponse<UserProfile>>(`${BASE}/me`, body).then((r) => r.data),

  changePassword: (body: ChangePasswordRequest) =>
    apiClient.put<ApiResponse<null>>(`${BASE}/me/password`, body).then((r) => r.data),

  getAll: (params?: PaginationParams) =>
    apiClient.get<ApiResponse<PaginatedResponse<User>>>(`${BASE}`, { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<User>>(`${BASE}/${id}`).then((r) => r.data),

  deactivate: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`${BASE}/${id}`).then((r) => r.data),
};
