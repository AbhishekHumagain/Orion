import { Fragment, useEffect } from "react";
import {
  Bars3Icon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
} from "@heroicons/react/24/outline";
import { Menu, Transition } from "@headlessui/react";
import { useNavigate, useMatches } from "react-router-dom";
import { useUIStore, useAuthStore } from "@/store";
import { Avatar } from "@/components/ui/Avatar";
import { useLogout } from "@/features/auth/hooks/useAuth";
import { APP_NAME, ROUTES } from "@/lib/constants";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { GlobalSearch } from "@/features/search/components/GlobalSearch";
import { ThemeToggle } from "./ThemeToggle";
import { PLAYGROUND_CATEGORIES } from "@/features/playground/categories";
import { cn } from "@/lib/utils";

// ─── Breadcrumb label map ─────────────────────────────────────────────────────
const ROUTE_LABELS: Record<string, string> = {
  [ROUTES.DASHBOARD]:          "Dashboard",
  [ROUTES.CONTENT]:            "Content Library",
  [ROUTES.PLAYGROUND]:         "Programming Concepts",
  // Every subject, so a new one in the catalogue gets its title without a change here.
  ...Object.fromEntries(PLAYGROUND_CATEGORIES.map((c) => [c.path, c.label])),
  [ROUTES.ANALYTICS]:          "Analytics",
  [ROUTES.UML]:                "UML Editor",
  [ROUTES.SRS]:                "SRS Builder",
  [ROUTES.WBS]:                "WBS Planner",
  [ROUTES.PROFILE]:            "Profile",
  [ROUTES.ADMIN]:              "Admin",
  [ROUTES.ADMIN_USERS]:        "Users",
  [ROUTES.ADMIN_INVITES]:      "Teacher Invitations",
  [ROUTES.ADMIN_CONTENT]:      "Content Moderation",
  [ROUTES.ADMIN_FEATURES]:     "Feature Flags",
};

export function Header() {
  const { toggleSidebar }   = useUIStore();
  const user                = useAuthStore((s) => s.user);
  const matches             = useMatches();
  const navigate            = useNavigate();
  const handleLogout        = useLogout();

  const currentPath  = matches[matches.length - 1]?.pathname ?? "";
  const currentLabel = ROUTE_LABELS[currentPath] ?? "Home";

  // The browser tab names the page, so several Orion tabs can be told apart and history
  // entries say where they lead.
  useEffect(() => {
    document.title = `${currentLabel} · ${APP_NAME}`;
  }, [currentLabel]);
  const fullName     = user ? `${user.firstName} ${user.lastName}` : "";

  return (
    <header className="h-[60px] bg-white border-b border-surface-border flex items-center px-5 gap-4 flex-shrink-0">

      {/* Mobile sidebar toggle */}
      <button
        onClick={toggleSidebar}
        className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
        aria-label="Toggle navigation"
      >
        <Bars3Icon className="w-5 h-5" />
      </button>

      {/* Page title */}
      <h1 className="text-[15px] font-semibold text-slate-800 hidden sm:block min-w-[80px]">
        {currentLabel}
      </h1>

      {/* ── Global search ────────────────────────────────────────────────── */}
      <GlobalSearch />

      {/* ── Right actions ────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 ml-auto">

        {/* Notification bell — badge reflects real unread count */}
        <ThemeToggle />
        <NotificationBell />

        {/* ── Profile dropdown ─────────────────────────────────────────── */}
        {user && (
          <Menu as="div" className="relative">

            {/* Trigger — avatar button */}
            <Menu.Button className="flex items-center gap-2 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-700">
              <Avatar
                name={fullName}
                src={user.avatarUrl}
                size="sm"
                className="ring-2 ring-transparent hover:ring-primary-700/40 transition-all cursor-pointer"
              />
            </Menu.Button>

            {/* Dropdown panel */}
            <Transition
              as={Fragment}
              enter="transition ease-out duration-150"
              enterFrom="opacity-0 translate-y-1 scale-95"
              enterTo="opacity-100 translate-y-0 scale-100"
              leave="transition ease-in duration-100"
              leaveFrom="opacity-100 translate-y-0 scale-100"
              leaveTo="opacity-0 translate-y-1 scale-95"
            >
              <Menu.Items className="absolute right-0 mt-2 w-56 origin-top-right bg-white rounded-xl shadow-modal border border-surface-border focus:outline-none z-50">

                {/* User info header */}
                <div className="px-4 py-3 border-b border-surface-border">
                  <p className="text-[13px] font-semibold text-slate-900 truncate">{fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{user.email}</p>
                </div>

                <div className="py-1.5">
                  {/* View Profile */}
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={() => navigate(ROUTES.PROFILE)}
                        className={cn(
                          "flex w-full items-center gap-2.5 px-4 py-2 text-[13px] transition-colors",
                          active ? "bg-slate-50 text-slate-900" : "text-slate-700"
                        )}
                      >
                        <UserCircleIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        View Profile
                      </button>
                    )}
                  </Menu.Item>

                  {/* Settings */}
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={() => navigate(ROUTES.PROFILE)}
                        className={cn(
                          "flex w-full items-center gap-2.5 px-4 py-2 text-[13px] transition-colors",
                          active ? "bg-slate-50 text-slate-900" : "text-slate-700"
                        )}
                      >
                        <Cog6ToothIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        Settings
                      </button>
                    )}
                  </Menu.Item>
                </div>

                {/* Divider + Logout */}
                <div className="border-t border-surface-border py-1.5">
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={handleLogout}
                        className={cn(
                          "flex w-full items-center gap-2.5 px-4 py-2 text-[13px] transition-colors",
                          active ? "bg-red-50 text-red-600" : "text-red-500"
                        )}
                      >
                        <ArrowRightOnRectangleIcon className="w-4 h-4 flex-shrink-0" />
                        Logout
                      </button>
                    )}
                  </Menu.Item>
                </div>

              </Menu.Items>
            </Transition>
          </Menu>
        )}
      </div>
    </header>
  );
}
