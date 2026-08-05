import type { UserRole } from "./auth.types";

// ─── Dashboard stats (GET /api-bo/dashboard/stats) ───────────────────────────
// Mirrors Static.Application.Backoffice.Dashboard.Dtos.DashboardStatsDto.
// The endpoint returns this object RAW (not wrapped in ApiResponse).

export interface RoleCount {
  role:  string;
  count: number;
}

export interface UserStats {
  total:    number;
  active:   number;
  inactive: number;
  students: number;
  teachers: number;
  admins:   number;
  byRole:   RoleCount[];
}

/** Per-feature content counts. `feature` e.g. "Playground", "Uml", "Srs", "Wbs". */
export interface ContentStat {
  feature:        string;
  total:          number;
  published:      number;
  unpublished:    number;
  teacherContent: number;
  studentContent: number;
}

export interface LoginStats {
  totalAttempts: number;
  successful:    number;
  failed:        number;
  last24Hours:   number;
  last7Days:     number;
}

export interface DashboardStats {
  users:         UserStats;
  content:       ContentStat[];
  contentTotals: ContentStat;
  logins:        LoginStats;
}

// ─── Activity feed (GET /api-bo/dashboard/activities) ────────────────────────
// Mirrors ActivityItemDto. The endpoint wraps the list as { data, page, size, count }.

export interface ActivityItem {
  feature:   string;            // "Playground" | "Uml" | "Srs" | "Wbs" | "Auth"
  action:    string;            // "Created" | "Updated" | "Login"
  title:     string;
  userId:    string | null;
  timestamp: string;            // ISO UTC
}

export interface ActivityFeedResponse {
  data:  ActivityItem[];
  page:  number;
  size:  number;
  count: number;
}

// ─── Back-office users (GET /api-bo/users) ───────────────────────────────────
// The endpoint returns raw Keycloak UserRepresentation dictionaries wrapped as
// { data, total }. Roles are NOT included by Keycloak's list endpoint.

export interface KeycloakUser {
  id:                string;
  username:          string;
  email?:            string;
  firstName?:        string;
  lastName?:         string;
  enabled:           boolean;
  emailVerified?:    boolean;
  createdTimestamp?: number;   // epoch ms
}

export interface BoUsersResponse {
  data:  KeycloakUser[];
  total: number;
}

// ─── Feature flags (client-only placeholder — no backend yet) ────────────────

export interface FeatureFlag {
  id:                string;
  key:               string;
  label:             string;
  description:       string;
  enabledForRoles:   UserRole[];
  isGloballyEnabled: boolean;
  updatedAt:         string;
}

export interface UpdateFeatureFlagRequest {
  isGloballyEnabled?: boolean;
  enabledForRoles?:   UserRole[];
}
