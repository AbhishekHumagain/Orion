import { Bars3Icon, BellIcon } from "@heroicons/react/24/outline";
import { useUIStore, useAuthStore } from "@/store";
import { Avatar } from "@/components/ui/Avatar";
import { NavLink } from "react-router-dom";
import { ROUTES } from "@/lib/constants";

interface HeaderProps {
  title?: string;
}

export function Header({ title }: HeaderProps) {
  const { toggleSidebar } = useUIStore();
  const user = useAuthStore((s) => s.user);

  return (
    <header className="h-16 bg-white border-b border-surface-border flex items-center px-4 gap-4 flex-shrink-0">
      {/* Mobile menu toggle */}
      <button
        onClick={toggleSidebar}
        className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
        aria-label="Toggle menu"
      >
        <Bars3Icon className="w-5 h-5" />
      </button>

      {/* Page title */}
      {title && (
        <h1 className="text-base font-semibold text-slate-900 hidden sm:block">{title}</h1>
      )}

      <div className="ml-auto flex items-center gap-2">
        {/* Notifications (placeholder) */}
        <button className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors">
          <BellIcon className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full" />
        </button>

        {/* Avatar shortcut to profile */}
        {user && (
          <NavLink to={ROUTES.PROFILE}>
            <Avatar
              name={`${user.firstName} ${user.lastName}`}
              src={user.avatarUrl}
              size="sm"
              className="cursor-pointer ring-2 ring-transparent hover:ring-primary-300 transition-all"
            />
          </NavLink>
        )}
      </div>
    </header>
  );
}
