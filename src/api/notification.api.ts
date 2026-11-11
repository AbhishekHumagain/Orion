import { apiClient } from "./client";
import type { NotificationPage } from "@/types";

/** The signed-in user's own notifications. No endpoint here accepts a user id. */
export const notificationsApi = {
  /** GET /api/notifications */
  getMine: (params?: { unreadOnly?: boolean; skip?: number; take?: number }) =>
    apiClient.get<NotificationPage>("/notifications", { params }).then((r) => r.data),

  /** POST /api/notifications/{id}/seen */
  markSeen: (notificationId: string) =>
    apiClient.post<void>(`/notifications/${notificationId}/seen`).then((r) => r.data),

  /** POST /api/notifications/seen — marks every unread one read. */
  markAllSeen: () =>
    apiClient.post<{ updated: number }>("/notifications/seen").then((r) => r.data),
};
