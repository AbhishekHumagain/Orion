import { apiClient } from "./client";
import type {
  ApiResponse,
  PaginatedResponse,
  Class,
  ClassDetail,
  CreateClassRequest,
  UpdateClassRequest,
  EnrollRequest,
  SetModuleVisibilityRequest,
  WeeklyModule,
  PaginationParams,
} from "@/types";

const BASE = "/classes";

export const classesApi = {
  getAll: (params?: PaginationParams) =>
    apiClient.get<ApiResponse<PaginatedResponse<Class>>>(`${BASE}`, { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<ClassDetail>>(`${BASE}/${id}`).then((r) => r.data),

  create: (body: CreateClassRequest) =>
    apiClient.post<ApiResponse<Class>>(`${BASE}`, body).then((r) => r.data),

  update: (id: string, body: UpdateClassRequest) =>
    apiClient.put<ApiResponse<Class>>(`${BASE}/${id}`, body).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`${BASE}/${id}`).then((r) => r.data),

  enroll: (body: EnrollRequest) =>
    apiClient.post<ApiResponse<Class>>(`${BASE}/enroll`, body).then((r) => r.data),

  unenroll: (classId: string) =>
    apiClient.delete<ApiResponse<null>>(`${BASE}/${classId}/enroll`).then((r) => r.data),

  removeStudent: (classId: string, userId: string) =>
    apiClient.delete<ApiResponse<null>>(`${BASE}/${classId}/students/${userId}`).then((r) => r.data),

  getModules: (classId: string) =>
    apiClient.get<ApiResponse<WeeklyModule[]>>(`${BASE}/${classId}/modules`).then((r) => r.data),

  setModuleVisibility: (classId: string, body: SetModuleVisibilityRequest) =>
    apiClient.put<ApiResponse<WeeklyModule>>(`${BASE}/${classId}/modules/visibility`, body).then((r) => r.data),
};
