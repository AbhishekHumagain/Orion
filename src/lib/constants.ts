import type { UserRole } from "@/types";

export const APP_NAME = import.meta.env.VITE_APP_NAME ?? "Orion";

// ─── Roles ────────────────────────────────────────────────────────────────────
export const ROLES = {
  STUDENT:    "Student"    as UserRole,
  TEACHER:    "Teacher"    as UserRole,
  SUPER_ADMIN: "SuperAdmin" as UserRole,
};

// ─── Route paths ─────────────────────────────────────────────────────────────
export const ROUTES = {
  // Auth
  LOGIN:    "/login",
  REGISTER: "/register",
  FORGOT:   "/forgot-password",
  // Where Keycloak returns the browser after "Continue with Google".
  AUTH_CALLBACK: "/auth/callback",
  // Public: redeeming a teacher invitation. The token is the credential, so this
  // route must stay outside the authenticated shell.
  INVITE:   "/invite/:token",

  // Core app
  HOME:        "/",
  DASHBOARD:   "/dashboard",
  PROFILE:     "/profile",

  // Content Library — everything the user can open, in one list
  CONTENT: "/content",

  // Programming Concepts — the index of subjects. Each subject's own route
  // comes from features/playground/categories.ts
  PLAYGROUND: "/playground",

  // Student progress, for teachers and admins
  ANALYTICS: "/analytics",

  // SDLC tools
  SRS: "/sdlc/srs",
  UML: "/sdlc/uml",
  WBS: "/sdlc/wbs",

  // Extras

  // Admin
  ADMIN:          "/admin",
  ADMIN_USERS:    "/admin/users",
  ADMIN_INVITES:  "/admin/invitations",
  ADMIN_FEATURES: "/admin/features",
  ADMIN_CONTENT:  "/admin/content",
} as const;

// ─── Query keys factory ───────────────────────────────────────────────────────
export const QK = {
  auth:     { me: ["auth", "me"] },
  users:    {
    all:    (p?: object)  => ["users", p ?? {}],
    detail: (id: string)  => ["users", id],
  },
  content:  {
    all:      (p?: object) => ["content", p ?? {}],
    detail:   (id: string) => ["content", id],
    progress: (id: string) => ["content", id, "progress"],
  },
  playground: {
    snippets: ["playground", "snippets"],
  },
  srs:  { all: ["srs"], detail: (id: string) => ["srs", id] },
  uml:  { all: ["uml"], detail: (id: string) => ["uml", id] },
  wbs:  { all: ["wbs"], detail: (id: string) => ["wbs", id] },
  profile: { me: ["profile", "me"] },
  features: { mine: ["features", "mine"] },
  notifications: { all: (p?: object) => ["notifications", p ?? {}] },
  invitations: {
    all:     (p?: object) => ["invitations", p ?? {}],
    preview: (token: string) => ["invitations", "preview", token],
  },
  admin: {
    stats:      ["admin", "stats"],
    activities: (page: number, size: number) => ["admin", "activities", page, size],
    users:      ["admin", "users"],
    features:   ["admin", "features"],
    moderationRoot:   ["admin", "moderation"],
    moderation:       (p: object) => ["admin", "moderation", "list", p],
    moderationDetail: (feature: string, id: string) => ["admin", "moderation", "detail", feature, id],
  },
} as const;
