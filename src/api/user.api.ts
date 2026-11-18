import { apiClient, API_ORIGIN } from "./client";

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
