// ─── Feature flags ────────────────────────────────────────────────────────────
// An administrator can switch each platform feature on or off for students and
// for teachers. Administrators always keep access.

export type PlatformFeature = "Playground" | "Uml" | "Srs" | "Wbs";

/** GET /api/features — one feature, as it applies to the signed-in user. */
export interface MyFeature {
  feature: PlatformFeature;
  enabled: boolean;
}

/** GET /api-bo/features — one feature's setting per role. */
export interface FeatureFlag {
  feature:        PlatformFeature;
  studentEnabled: boolean;
  teacherEnabled: boolean;
}

/** PUT /api-bo/features/{feature} */
export interface SetFeatureFlagRequest {
  studentEnabled: boolean;
  teacherEnabled: boolean;
}
