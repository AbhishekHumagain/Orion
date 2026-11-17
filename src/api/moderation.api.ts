import { apiClient, API_ORIGIN } from "./client";
import type {
  ModerationContentDetail,
  ModerationFeature,
  ModerationListParams,
  ModerationPage,
} from "@/types";

// Admin routes live under /api-bo, which sits beside /api rather than under it, so they
// need an absolute URL to bypass apiClient's `${BASE_URL}/api` baseURL.
const BO = `${API_ORIGIN}/api-bo/moderation/content`;

/** Content moderation. Every route requires the SuperAdmin role. */
export const moderationApi = {
  /** GET /api-bo/moderation/content — content from every feature, newest change first. */
  list: (params: ModerationListParams) =>
    apiClient.get<ModerationPage>(BO, { params }).then((r) => r.data),

  /**
   * GET /api-bo/moderation/content/{feature}/{id}
   * A plain-text preview. Works on unpublished content and content owned by others.
   */
  detail: (feature: ModerationFeature, id: string) =>
    apiClient.get<ModerationContentDetail>(`${BO}/${feature}/${id}`).then((r) => r.data),

  /**
   * PATCH /api-bo/moderation/content/{feature}/{id}/unpublish
   * Hides it from students; the author keeps it and is told why.
   */
  unpublish: (feature: ModerationFeature, id: string, reason?: string) =>
    apiClient
      .patch<void>(`${BO}/${feature}/${id}/unpublish`, { reason: reason || null })
      .then((r) => r.data),

  /**
   * PATCH /api-bo/moderation/content/{feature}/{id}/publish
   * Makes it visible to students again. 409 for a student's document.
   */
  publish: (feature: ModerationFeature, id: string, reason?: string) =>
    apiClient
      .patch<void>(`${BO}/${feature}/${id}/publish`, { reason: reason || null })
      .then((r) => r.data),

  /** DELETE /api-bo/moderation/content/{feature}/{id} — removes it for everyone. */
  remove: (feature: ModerationFeature, id: string, reason?: string) =>
    apiClient
      .delete<void>(`${BO}/${feature}/${id}`, { params: reason ? { reason } : undefined })
      .then((r) => r.data),
};
