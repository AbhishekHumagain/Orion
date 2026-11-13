import { ROLES, ROUTES } from "@/lib/constants";
import { PLAYGROUND_CATEGORIES } from "@/features/playground/categories";
import type { UserRole } from "@/types";

/**
 * Places in the app that search can jump to. These are matched in the browser:
 * they are routes, not data, so the API knows nothing about them.
 */
export interface PageEntry {
  label:     string;
  path:      string;
  /** Shown under the label. */
  detail:    string;
  /** Extra words that should find this page, e.g. "password" for Profile. */
  keywords?: string;
  /** Who can open it. Everyone when omitted. */
  roles?:    UserRole[];
}

const STAFF: UserRole[] = [ROLES.TEACHER, ROLES.SUPER_ADMIN];
const ADMIN: UserRole[] = [ROLES.SUPER_ADMIN];

const PAGES: PageEntry[] = [
  { label: "Dashboard",            path: ROUTES.DASHBOARD,  detail: "Home",         keywords: "home overview" },
  { label: "Programming Concepts", path: ROUTES.PLAYGROUND, detail: "All subjects", keywords: "playground lessons subjects code" },
  ...PLAYGROUND_CATEGORIES.map((c): PageEntry => ({
    label: c.label, path: c.path, detail: "Programming Concepts", keywords: c.title,
  })),
  { label: "Content Library", path: ROUTES.CONTENT, detail: "Lessons and documents",        keywords: "browse all content" },
  { label: "UML Editor",      path: ROUTES.UML,     detail: "SDLC tool",                    keywords: "diagram plantuml class sequence" },
  { label: "SRS Builder",     path: ROUTES.SRS,     detail: "SDLC tool",                    keywords: "software requirements specification document" },
  { label: "WBS Planner",     path: ROUTES.WBS,     detail: "SDLC tool",                    keywords: "work breakdown structure plan" },
  { label: "Chat",            path: ROUTES.CHAT,    detail: "Messages",                     keywords: "messages" },
  { label: "Profile",         path: ROUTES.PROFILE, detail: "Your account",                 keywords: "account settings password photo avatar notifications language" },
  { label: "Analytics",       path: ROUTES.ANALYTICS, detail: "Student progress",           keywords: "statistics progress completion quiz", roles: STAFF },
  { label: "Admin Dashboard",     path: ROUTES.ADMIN,          detail: "Administration", keywords: "stats logins activity", roles: ADMIN },
  { label: "User Management",     path: ROUTES.ADMIN_USERS,    detail: "Administration", keywords: "users accounts",        roles: ADMIN },
  { label: "Teacher Invitations", path: ROUTES.ADMIN_INVITES,  detail: "Administration", keywords: "invite teachers",       roles: ADMIN },
  { label: "Content Moderation",  path: ROUTES.ADMIN_CONTENT,  detail: "Administration", keywords: "moderate",              roles: ADMIN },
  { label: "Feature Flags",       path: ROUTES.ADMIN_FEATURES, detail: "Administration", keywords: "toggles",               roles: ADMIN },
];

/** Pages the role can open whose name or keywords contain the term. Name matches come first. */
export function searchPages(term: string, role: UserRole | undefined, limit = 4): PageEntry[] {
  const q = term.trim().toLowerCase();
  if (!q) return [];

  const allowed = PAGES.filter((p) => !p.roles || (role !== undefined && p.roles.includes(role)));
  const byName    = allowed.filter((p) => p.label.toLowerCase().includes(q));
  const byKeyword = allowed.filter((p) => !byName.includes(p) && p.keywords?.toLowerCase().includes(q));
  return [...byName, ...byKeyword].slice(0, limit);
}
