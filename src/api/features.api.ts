import { apiClient, API_ORIGIN } from "./client";
import type { FeatureFlag, MyFeature, PlatformFeature, SetFeatureFlagRequest } from "@/types";

// Admin routes live under /api-bo, which sits beside /api rather than under it, so they
// need an absolute URL to bypass apiClient's `${BASE_URL}/api` baseURL.
const BO = `${API_ORIGIN}/api-bo/features`;

export const featuresApi = {
  /** GET /api/features — which features the signed-in user may use. */
  mine: () => apiClient.get<MyFeature[]>("/features").then((r) => r.data),

  /** GET /api-bo/features — every feature's setting per role. SuperAdmin only. */
  all: () => apiClient.get<FeatureFlag[]>(BO).then((r) => r.data),

  /** PUT /api-bo/features/{feature} — applies to students' and teachers' next request. */
  set: (feature: PlatformFeature, body: SetFeatureFlagRequest) =>
    apiClient.put<FeatureFlag>(`${BO}/${feature}`, body).then((r) => r.data),
};
