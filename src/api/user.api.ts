import { apiClient, API_ORIGIN } from "./client";
import type {
  RegisterStudentRequest,
  RegisterTeacherRequest,
  BoUsersResponse,
} from "@/types";

// ─── User registration ────────────────────────────────────────────────────────

export const usersApi = {
  /**
   * POST /api/users/students
   * Register a new student account.
   * Assigns the "Student" realm role in Keycloak.
   * Returns 201 Created on success, 409 if username/email already exists.
   */
  registerStudent: (body: RegisterStudentRequest) =>
    apiClient
      .post<void>("/users/students", body)
      .then((r) => r.data),

  /**
   * POST /api/users/teachers
   * Register a new teacher account.
   * Assigns the "Teacher" realm role in Keycloak.
   * Returns 201 Created on success, 409 if username/email already exists.
   */
  registerTeacher: (body: RegisterTeacherRequest) =>
    apiClient
      .post<void>("/users/teachers", body)
      .then((r) => r.data),
};

// ─── Back-office user management (SuperAdmin only) ───────────────────────────

export const boUsersApi = {
  /**
   * GET /api-bo/users
   * List all users in the Keycloak realm. Accessible by: SuperAdmin.
   * Backend wraps the raw Keycloak user list as { data, total }.
   */
  getAll: () =>
    apiClient
      .get<BoUsersResponse>(`${API_ORIGIN}/api-bo/users`)
      .then((r) => r.data),

  /**
   * DELETE /api-bo/users/{userId}
   * Permanently delete a user from Keycloak.
   * Accessible by: SuperAdmin.
   */
  delete: (userId: string) =>
    apiClient
      .delete<void>(`${API_ORIGIN}/api-bo/users/${userId}`)
      .then((r) => r.data),
};

// ─── File upload ─────────────────────────────────────────────────────────────

export const fileApi = {
  /**
   * POST /api/fileupload/uploadimage
   * Upload an image file (< 1 MB). Returns boolean success.
   */
  uploadImage: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient
      .post<boolean>("/fileupload/uploadimage", form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  /**
   * GET /api/fileupload/{id}
   * Retrieve a file stream by ID.
   */
  getFileUrl: (id: string) => `${import.meta.env.VITE_API_BASE_URL}/api/fileupload/${id}`,
};

// ─── Utils ────────────────────────────────────────────────────────────────────

export interface BizEnvironmentResponse {
  success: boolean;
  error?:  { code: string; message: string; traceId: string };
  data?:   string;
}

export const utilsApi = {
  /**
   * GET /api/utils/biz-environment
   * Fetch the current business environment string.
   */
  getBizEnvironment: () =>
    apiClient
      .get<BizEnvironmentResponse>("/utils/biz-environment")
      .then((r) => r.data),
};
