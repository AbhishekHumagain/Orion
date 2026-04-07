import { NavLink, useNavigate } from "react-router-dom";
import {
  HomeIcon,
  AcademicCapIcon,
  BookOpenIcon,
  CodeBracketIcon,
  DocumentTextIcon,
  RectangleGroupIcon,
  ChartBarSquareIcon,
  UsersIcon,
  CogIcon,
  ChevronLeftIcon,
  ArrowRightOnRectangleIcon,
} from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";
import { useAuthStore, useUIStore } from "@/store";
import { ROUTES, APP_NAME } from "@/lib/constants";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { authApi } from "@/api";
import toast from "react-hot-toast";

interface NavItem {
  label:   string;
  path:    string;
  icon:    React.ElementType;
  roles?:  string[];
}

const navItems: NavItem[] = [
  { label: "Dashboard",  path: ROUTES.DASHBOARD,  icon: HomeIcon },
  { label: "Classes",    path: ROUTES.CLASSES,    icon: AcademicCapIcon },
  { label: "Content",    path: ROUTES.CONTENT,    icon: BookOpenIcon },
  { label: "Playground", path: ROUTES.PLAYGROUND, icon: CodeBracketIcon },
  { label: "SRS Builder", path: ROUTES.SRS,       icon: DocumentTextIcon },
  { label: "UML Editor",  path: ROUTES.UML,       icon: RectangleGroupIcon },
  { label: "WBS Planner", path: ROUTES.WBS,       icon: ChartBarSquareIcon },
];

const adminNavItems: NavItem[] = [
  { label: "Users",    path: ROUTES.ADMIN_USERS,    icon: UsersIcon,    roles: ["Admin"] },
  { label: "Features", path: ROUTES.ADMIN_FEATURES, icon: CogIcon,      roles: ["Admin"] },
];

export function Sidebar() {
  const { user, clearAuth } = useAuthStore();
  const { sidebarCollapsed, toggleSidebarCollapsed } = useUIStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try { await authApi.logout(); } catch { /* best-effort */ }
    clearAuth();
    navigate(ROUTES.LOGIN);
    toast.success("Logged out successfully");
  };

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-white border-r border-surface-border",
        "transition-all duration-200",
        sidebarCollapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-surface-border flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">O</span>
        </div>
        {!sidebarCollapsed && (
          <span className="text-slate-900 font-bold text-lg tracking-tight truncate">{APP_NAME}</span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2">
        <ul className="space-y-0.5">
          {navItems.map((item) => (
            <NavItem key={item.path} item={item} collapsed={sidebarCollapsed} />
          ))}
        </ul>

        {user?.role === "Admin" && (
          <>
            <div className={cn("my-3 mx-2 border-t border-surface-border")} />
            {!sidebarCollapsed && (
              <p className="px-2 mb-1 text-2xs font-semibold uppercase tracking-widest text-slate-400">
                Admin
              </p>
            )}
            <ul className="space-y-0.5">
              {adminNavItems.map((item) => (
                <NavItem key={item.path} item={item} collapsed={sidebarCollapsed} />
              ))}
            </ul>
          </>
        )}
      </nav>

      {/* User + collapse button */}
      <div className="border-t border-surface-border px-2 py-3 flex-shrink-0 space-y-1">
        {user && (
          <NavLink
            to={ROUTES.PROFILE}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-2.5 w-full rounded-lg px-2 py-2 transition-colors",
                isActive ? "bg-primary-50 text-primary-700" : "text-slate-600 hover:bg-slate-50"
              )
            }
          >
            <Avatar name={`${user.firstName} ${user.lastName}`} src={user.avatarUrl} size="sm" />
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {user.firstName} {user.lastName}
                </p>
                <p className="caption truncate">{user.role}</p>
              </div>
            )}
          </NavLink>
        )}

        <button
          onClick={handleLogout}
          className={cn(
            "flex items-center gap-2.5 w-full rounded-lg px-2 py-2",
            "text-sm text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
          )}
        >
          <ArrowRightOnRectangleIcon className="w-5 h-5 flex-shrink-0" />
          {!sidebarCollapsed && <span>Logout</span>}
        </button>

        <Button
          variant="ghost"
          size="xs"
          onClick={toggleSidebarCollapsed}
          className="w-full justify-center text-slate-400"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronLeftIcon
            className={cn("w-4 h-4 transition-transform duration-200", sidebarCollapsed && "rotate-180")}
          />
        </Button>
      </div>
    </aside>
  );
}

function NavItem({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const Icon = item.icon;
  return (
    <li>
      <NavLink
        to={item.path}
        className={({ isActive }) =>
          cn(
            "flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium transition-colors",
            isActive
              ? "bg-primary-50 text-primary-700"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          )
        }
        title={collapsed ? item.label : undefined}
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </NavLink>
    </li>
  );
}
