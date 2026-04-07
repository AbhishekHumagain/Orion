import { apiClient } from "./client";
import type {
  ApiResponse,
  FeatureFlag,
  UpdateFeatureFlagRequest,
  PlatformStats,
} from "@/types";

const BASE = "/admin";

export const adminApi = {
  getStats: () =>
    apiClient.get<ApiResponse<PlatformStats>>(`${BASE}/stats`).then((r) => r.data),

  getFeatureFlags: () =>
    apiClient.get<ApiResponse<FeatureFlag[]>>(`${BASE}/features`).then((r) => r.data),

  updateFeatureFlag: (id: string, body: UpdateFeatureFlagRequest) =>
    apiClient.put<ApiResponse<FeatureFlag>>(`${BASE}/features/${id}`, body).then((r) => r.data),
};
