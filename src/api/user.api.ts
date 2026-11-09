import { apiClient, API_ORIGIN } from "./client";

/**
 * The API's `Result<T>` wrapper. Most endpoints unwrap this before responding; the
 * file-upload endpoint returns it verbatim.
 */
interface ResultEnvelope<T> {
  success: boolean;
  data?:   T;
  error?:  { code?: number; message?: string };
}
import type {
  RegisterStudentRequest,
  BoUsersResponse,
} from "@/types";

// ─── User registration ────────────────────────────────────────────────────────
// Students only. Teachers are created by redeeming an admin invitation
// (see invitation.api.ts) — the public teacher endpoint was removed, because an
// anonymous caller could use it to grant themselves a teaching role.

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
   * POST /api/fileupload/UploadImage
   * Uploads an image (under 1 MB) and resolves to the stored reference.
   *
   * This endpoint is the one place that returns the API's `Result<T>` envelope rather
   * than a bare body, so the reference has to be read out of `data`. (Its
   * ProducesResponseType says `bool`, which is simply wrong — the handler returns
   * `Result<string>`.) A failed upload rejects, so callers can treat it like any other
   * request.
   */
  uploadImage: (file: File): Promise<string> => {
    const form = new FormData();
    form.append("file", file);
    return apiClient
      .post<ResultEnvelope<string>>("/fileupload/UploadImage", form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => {
        const { success, data, error } = r.data;
        if (!success || !data) {
          throw new Error(error?.message ?? "The image could not be uploaded.");
        }
        return data;
      });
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
