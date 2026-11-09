import { apiClient } from "./client";
import type {
  ChangePasswordRequest,
  Profile,
  UpdatePreferencesRequest,
  UpdateProfileRequest,
} from "@/types";

/**
 * The signed-in user's own profile. These are relative paths, so apiClient's
 * `${BASE_URL}/api` baseURL applies — unlike the /api-bo admin routes.
 */
export const profileApi = {
  /** GET /api/profile */
  get: () => apiClient.get<Profile>("/profile").then((r) => r.data),

  /** PUT /api/profile — returns the updated profile. */
  update: (body: UpdateProfileRequest) =>
    apiClient.put<Profile>("/profile", body).then((r) => r.data),

  /** PUT /api/profile/preferences */
  updatePreferences: (body: UpdatePreferencesRequest) =>
    apiClient.put<Profile>("/profile/preferences", body).then((r) => r.data),

  /**
   * POST /api/profile/photo — uploads a new avatar and returns the updated profile.
   * The image is stored by the API, which serves it from /api/profile/photo/{userId}.
   */
  uploadPhoto: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient
      .post<Profile>("/profile/photo", form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  /** DELETE /api/profile/photo — removes the avatar, falling back to initials. */
  removePhoto: () =>
    apiClient.delete<Profile>("/profile/photo").then((r) => r.data),

  /** POST /api/profile/password — 204 on success; the current password is required. */
  changePassword: (body: ChangePasswordRequest) =>
    apiClient.post<void>("/profile/password", body).then((r) => r.data),
};
