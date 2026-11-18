import { useState, useEffect, type ElementType } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu } from "@headlessui/react";
import {
  HomeIcon,
  Squares2X2Icon,
  CodeBracketSquareIcon,
  RectangleGroupIcon,
  DocumentTextIcon,
  ChevronDownIcon,
  EllipsisVerticalIcon,
  ArrowRightOnRectangleIcon,
  UserCircleIcon,
  ChartBarSquareIcon,
  ShieldCheckIcon,
  BookOpenIcon,
  PresentationChartLineIcon,
} from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import { ROUTES, APP_NAME, ROLES } from "@/lib/constants";
import { Avatar } from "@/components/ui/Avatar";
import { useLogout } from "@/features/auth/hooks/useAuth";
import { SidebarLessons } from "./SidebarLessons";
import { PLAYGROUND_CATEGORIES } from "@/features/playground/categories";
import { useFeatures } from "@/hooks/useFeatures";
import type { PlatformFeature, PlaygroundCategory } from "@/types";

// ─── Orion constellation logo ─────────────────────────────────────────────────
function OrionLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Outer orbit ring */}
      <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="1.2" opacity="0.25" />
      {/* Shoulder stars (top) */}
      <circle cx="9"  cy="9"  r="1.4" fill="currentColor" opacity="0.7" />
      <circle cx="23" cy="9"  r="1.4" fill="currentColor" opacity="0.7" />
      {/* Orion's Belt — 3 diagonal stars */}
      <circle cx="11" cy="17" r="1.8" fill="currentColor" />
      <circle cx="16" cy="15" r="1.8" fill="currentColor" />
      <circle cx="21" cy="13" r="1.8" fill="currentColor" />
      {/* Belt connector line */}
      <line x1="11" y1="17" x2="21" y2="13"
            stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />
      {/* Foot stars (bottom) */}
      <circle cx="10" cy="23" r="1.4" fill="currentColor" opacity="0.7" />
      <circle cx="23" cy="22" r="1.4" fill="currentColor" opacity="0.7" />
    </svg>
  );
}

// ─── Navigation data types ────────────────────────────────────────────────────
type NavLeaf = {
  kind:  "leaf";
  label: string;
  path:  string;
  /** Playground category — its lessons are listed under this entry when it's open. */
  category?: PlaygroundCategory;
};

type NavGroup = {
  kind:  "group";
  id:    string;
  label: string;
  icon:  ElementType;
  items: NavLeaf[];
};

type NavSection = {
  kind:  "section";
  id:    string;
  label: string;
  icon:  ElementType;
  items: (NavGroup | NavLeaf)[];
};

// Top-level direct link (no dropdown, no children)
type NavTopLink = {
  kind:  "toplink";
  label: string;
  path:  string;
  icon:  ElementType;
  /** Shown to teachers and administrators only. */
  staffOnly?: boolean;
  /** Hidden when this feature is switched off for the user. */
  feature?:   PlatformFeature;
};

type NavTopItem = NavTopLink | NavSection;

// ─── Navigation config ────────────────────────────────────────────────────────
const NAVIGATION: NavTopItem[] = [
  // Home is a direct link to Dashboard — no dropdown
  { kind: "toplink", label: "Home", path: ROUTES.DASHBOARD, icon: HomeIcon },

  // These two existed as routes but could only be reached from dashboard buttons or search.
  { kind: "toplink", label: "Content Library", path: ROUTES.CONTENT, icon: BookOpenIcon },
  {
    kind: "toplink", label: "Analytics", path: ROUTES.ANALYTICS, icon: PresentationChartLineIcon,
    staffOnly: true, feature: "Playground",
  },

  {
    kind: "section", id: "applications", label: "Applications", icon: Squares2X2Icon,
    items: [
      {
        kind: "group", id: "playground", label: "Programming Concepts", icon: CodeBracketSquareIcon,
        items: PLAYGROUND_CATEGORIES.map((c): NavLeaf => ({
          kind: "leaf", label: c.label, path: c.path, category: c.category,
        })),
      },
      {
        kind: "group", id: "uml", label: "UML Diagram", icon: RectangleGroupIcon,
        items: [
          { kind: "leaf", label: "UML Editor", path: ROUTES.UML },
        ],
      },
      {
        kind: "group", id: "srs", label: "SRS Builder", icon: DocumentTextIcon,
        items: [
          { kind: "leaf", label: "SRS Editor", path: ROUTES.SRS },
        ],
      },
      {
        kind: "group", id: "wbs", label: "WBS Planner", icon: ChartBarSquareIcon,
        items: [
          { kind: "leaf", label: "WBS Editor", path: ROUTES.WBS },
        ],
      },
    ],
  },
];

/** Which feature flag each Applications group belongs to. */
const GROUP_FEATURE: Record<string, PlatformFeature> = {
  playground: "Playground",
  uml:        "Uml",
  srs:        "Srs",
  wbs:        "Wbs",
};

// Admin-only section — appended to the nav for SuperAdmins.
const ADMIN_SECTION: NavSection = {
  kind: "section", id: "admin", label: "Administration", icon: ShieldCheckIcon,
  items: [
    { kind: "leaf", label: "Dashboard",     path: ROUTES.ADMIN },
    { kind: "leaf", label: "User Management", path: ROUTES.ADMIN_USERS },
    { kind: "leaf", label: "Teacher Invites", path: ROUTES.ADMIN_INVITES },
    { kind: "leaf", label: "Content",       path: ROUTES.ADMIN_CONTENT },
    { kind: "leaf", label: "Feature Flags", path: ROUTES.ADMIN_FEATURES },
  ],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function containsPath(items: (NavGroup | NavLeaf)[], pathname: string): boolean {
  return items.some((item) =>
    item.kind === "leaf"
      ? pathname === item.path || pathname.startsWith(item.path + "/")
      : containsPath(item.items, pathname)
  );
}

// ─── Sidebar component ────────────────────────────────────────────────────────
export function Sidebar() {
  const location = useLocation();
  const user     = useAuthStore((s) => s.user);
  const fullName = user ? `${user.firstName} ${user.lastName}` : "";
  const handleLogout = useLogout();

  const { isEnabled } = useFeatures();

  // A group whose feature an administrator has switched off for this role is left out.
  const isStaff = user?.role === ROLES.TEACHER || user?.role === ROLES.SUPER_ADMIN;

  const available = NAVIGATION
    .filter((item) =>
      item.kind !== "toplink"
      || ((!item.staffOnly || isStaff) && (!item.feature || isEnabled(item.feature))))
    .map((item): NavTopItem =>
    item.kind !== "section"
      ? item
      : {
          ...item,
          items: item.items.filter(
            (child) => child.kind !== "group" || !(child.id in GROUP_FEATURE) || isEnabled(GROUP_FEATURE[child.id]),
          ),
        },
  );

  // SuperAdmins get the extra Administration section.
  const navItems = user?.role === ROLES.SUPER_ADMIN
    ? [...available, ADMIN_SECTION]
    : available;

  const sections = navItems.filter((n): n is NavSection => n.kind === "section");

  // Which section panels are expanded (chevron open/closed)
  const [openSections, setOpenSections] = useState<Set<string>>(
    () => new Set(sections.map((s) => s.id))
  );

  // Accordion — only ONE group open at a time (null = all collapsed)
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  // Which top-level item owns the highlight.
  // null  → the "Home" toplink is active
  // "id"  → the section with that id is active
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  // Sync highlight + open group whenever the route changes
  useEffect(() => {
    let matchedSection: string | null = null;
    let matchedGroup:   string | null = null;

    for (const nav of navItems) {
      if (nav.kind !== "section") continue;
      if (!containsPath(nav.items, location.pathname)) continue;

      matchedSection = nav.id;
      for (const child of nav.items) {
        if (child.kind === "group" && containsPath(child.items, location.pathname)) {
          matchedGroup = child.id;
          break;
        }
      }
      break;
    }

    if (matchedSection) {
      setActiveSectionId(matchedSection);
      // Ensure the parent section panel is open
      setOpenSections((prev) => new Set([...prev, matchedSection!]));
      // Open only the matched group (closes any other)
      setOpenGroup(matchedGroup);
    } else {
      // Navigated to a toplink route (e.g. /dashboard) — clear section highlight
      setActiveSectionId(null);
      setOpenGroup(null);
    }
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSection = (id: string) => {
    // Clicking a section header makes it the active top-level item
    setActiveSectionId(id);
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // Accordion: opening a new group always collapses the previous one
  const toggleGroup = (id: string) =>
    setOpenGroup((prev) => (prev === id ? null : id));

  return (
    <aside className="w-56 flex flex-col h-screen bg-white border-r border-surface-border flex-shrink-0">

      {/* ── Logo ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2.5 px-5 h-[60px] border-b border-surface-border flex-shrink-0">
        <OrionLogo className="w-7 h-7 text-primary-900" />
        <span className="font-bold text-primary-900 text-[15px] tracking-tight">{APP_NAME}</span>
      </div>

      {/* ── Navigation ───────────────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-2" aria-label="Main navigation">
        {navItems.map((item) => {

          // ── Top-level direct link (e.g. Home → Dashboard) ────────────────
          if (item.kind === "toplink") {
            const Icon = item.icon;
            // Active only when no section has taken over the highlight AND the
            // URL matches — this prevents Home staying lit after clicking a section.
            const isActive = activeSectionId === null && location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setActiveSectionId(null)}
                className={cn(
                  "flex items-center gap-2.5 px-4 py-2.5 mb-0.5",
                  "border-l-[3px] transition-colors duration-150",
                  "tracking-widest uppercase text-[11px] font-bold",
                  isActive
                    ? "border-l-primary-900 dark:border-l-primary-400 bg-primary-900/10 dark:bg-primary-300/15 text-primary-900"
                    : "border-l-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                )}
              >
                <Icon className="w-[18px] h-[18px] flex-shrink-0" />
                {item.label}
              </Link>
            );
          }

          // ── Collapsible section ───────────────────────────────────────────
          const section     = item;
          const SectionIcon = section.icon;
          const isOpen      = openSections.has(section.id);
          // Section is "active" when the user explicitly clicked it OR a child
          // route is currently matched — NOT just because the panel is open.
          const isSectionActive =
            activeSectionId === section.id ||
            containsPath(section.items, location.pathname);

          return (
            <div key={section.id} className="mb-0.5">

              {/* Section header button */}
              <button
                onClick={() => toggleSection(section.id)}
                className={cn(
                  "w-full flex items-center gap-2.5 px-4 py-2.5",
                  "border-l-[3px] transition-colors duration-150 select-none",
                  "tracking-widest uppercase text-[11px] font-bold",
                  isSectionActive
                    ? "border-l-primary-900 dark:border-l-primary-400 bg-primary-900/10 dark:bg-primary-300/15 text-primary-900"
                    : "border-l-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                )}
              >
                <SectionIcon className="w-[18px] h-[18px] flex-shrink-0" />
                <span className="flex-1 text-left">{section.label}</span>
                <ChevronDownIcon
                  className={cn(
                    "w-3.5 h-3.5 transition-transform duration-200",
                    isOpen && "rotate-180"
                  )}
                />
              </button>

              {/* Section children */}
              {isOpen && (
                <div className="animate-slide-down">
                  {section.items.map((item) => {

                    // ── Leaf (direct link inside section) ───────────────
                    if (item.kind === "leaf") {
                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          className={({ isActive }) =>
                            cn(
                              "flex items-center gap-2.5 pl-10 pr-4 py-2 text-[13px]",
                              "border-l-[3px] transition-colors duration-150",
                              isActive
                                ? "border-l-primary-900 dark:border-l-primary-400 bg-primary-900/10 dark:bg-primary-300/15 text-primary-900 font-semibold"
                                : "border-l-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            )
                          }
                        >
                          {item.label}
                        </NavLink>
                      );
                    }

                    // ── Group (accordion sub-section) ────────────────────
                    const GroupIcon   = item.icon;
                    const groupOpen   = openGroup === item.id;
                    const groupActive = containsPath(item.items, location.pathname);

                    return (
                      <div key={item.id}>
                        <button
                          onClick={() => toggleGroup(item.id)}
                          className={cn(
                            "w-full flex items-center gap-2.5 pl-8 pr-4 py-2 text-[13px]",
                            "border-l-[3px] transition-colors duration-150",
                            groupActive
                              ? "border-l-primary-900 dark:border-l-primary-400 bg-primary-900/10 dark:bg-primary-300/15 text-primary-900 font-semibold"
                              : groupOpen
                              ? "border-l-primary-700/40 bg-slate-50 text-slate-800 font-medium"
                              : "border-l-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-800"
                          )}
                        >
                          {/* Icon chip */}
                          <span
                            className={cn(
                              "w-5 h-5 rounded flex items-center justify-center flex-shrink-0 transition-colors",
                              groupActive
                                ? "bg-primary-900 theme-fixed text-white"
                                : groupOpen
                                ? "bg-primary-800/20 dark:bg-primary-300/20 text-primary-900"
                                : "bg-slate-200 text-slate-500"
                            )}
                          >
                            <GroupIcon className="w-3 h-3" />
                          </span>
                          <span className="flex-1 text-left">{item.label}</span>
                          <ChevronDownIcon
                            className={cn(
                              "w-3 h-3 transition-transform duration-200",
                              groupOpen && "rotate-180"
                            )}
                          />
                        </button>

                        {/* Group leaves */}
                        {groupOpen && (
                          <div className="animate-slide-down">
                            {item.items.map((leaf) => {
                              const leafActive = location.pathname === leaf.path;
                              return (
                                <div key={leaf.path}>
                                  <NavLink
                                    to={leaf.path}
                                    className={({ isActive }) =>
                                      cn(
                                        "block pl-[3.75rem] pr-4 py-[7px] text-[12.5px]",
                                        "border-l-[3px] transition-colors duration-150",
                                        isActive
                                          ? "border-l-primary-900 dark:border-l-primary-400 bg-primary-900/10 dark:bg-primary-300/15 text-primary-900 font-semibold"
                                          : "border-l-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                                      )
                                    }
                                  >
                                    {leaf.label}
                                  </NavLink>
                                  {leaf.category && leafActive && (
                                    <SidebarLessons category={leaf.category} basePath={leaf.path} />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* ── User footer ──────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-3 bg-primary-900 flex-shrink-0">
        <Avatar name={fullName || "User"} src={user?.avatarUrl} size="sm" />

        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-white truncate leading-tight">
            {fullName || "User"}
          </p>
          <p className="text-[11px] text-primary-400 truncate leading-tight mt-0.5">
            {user?.email ?? ""}
          </p>
        </div>

        {/* Account menu — opens upward, since the footer sits at the bottom of the screen */}
        <Menu as="div" className="relative">
          <Menu.Button
            title="Account"
            aria-label="Account menu"
            className="p-1 rounded text-primary-400 hover:text-white hover:bg-primary-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <EllipsisVerticalIcon className="w-5 h-5" />
          </Menu.Button>

          <Menu.Items className="absolute bottom-full right-0 mb-2 w-44 origin-bottom-right bg-white rounded-xl shadow-modal border border-surface-border py-1.5 focus:outline-none z-50">
            <Menu.Item>
              {({ active }) => (
                <Link
                  to={ROUTES.PROFILE}
                  className={cn(
                    "flex w-full items-center gap-2.5 px-4 py-2 text-[13px] transition-colors",
                    active ? "bg-slate-50 text-slate-900" : "text-slate-700",
                  )}
                >
                  <UserCircleIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  Profile
                </Link>
              )}
            </Menu.Item>
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={handleLogout}
                  className={cn(
                    "flex w-full items-center gap-2.5 px-4 py-2 text-[13px] transition-colors",
                    active ? "bg-red-50 text-red-600" : "text-red-500",
                  )}
                >
                  <ArrowRightOnRectangleIcon className="w-4 h-4 flex-shrink-0" />
                  Logout
                </button>
              )}
            </Menu.Item>
          </Menu.Items>
        </Menu>
      </div>
    </aside>
  );
}
