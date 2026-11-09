import { apiClient, API_ORIGIN } from "./client";
import type { DashboardStats, ActivityFeedResponse } from "@/types";

// The back-office dashboard lives under /api-bo (not /api), so we pass an
// absolute URL to override the apiClient's `${BASE_URL}/api` baseURL.
// The JWT request interceptor still attaches the Bearer token automatically.
const BO = `${API_ORIGIN}/api-bo/dashboard`;

export const adminApi = {
  /**
   * GET /api-bo/dashboard/stats
   * Aggregate user / content / login statistics. SuperAdmin only.
   * Returns the DashboardStats object directly (not wrapped in ApiResponse).
   */
  getStats: () =>
    apiClient.get<DashboardStats>(`${BO}/stats`).then((r) => r.data),
  /**
   * GET /api-bo/dashboard/activities?page&size
   * Unified, time-ordered feed of recent student/teacher activity. SuperAdmin only.
   */
  getActivities: (page = 1, size = 20) =>
    apiClient
      .get<ActivityFeedResponse>(`${BO}/activities`, { params: { page, size } })
      .then((r) => r.data),
};
