import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Spinner } from "@/components/ui/Spinner";
import { useUIStore } from "@/store";
import { cn } from "@/lib/utils";
import { useNotificationStream } from "@/features/notifications/hooks/useNotifications";
import { useSessionKeepAlive } from "@/features/auth/hooks/useSessionKeepAlive";

export function AppLayout() {
  const { sidebarOpen, setSidebarOpen } = useUIStore();

  // One connection for the whole authenticated shell. Mounted here rather than in the
  // bell so it survives the dropdown closing, and so a single socket serves every page.
  useNotificationStream();

  // Renews the session for someone who is active but not making requests.
  useSessionKeepAlive();

  return (
    <div className="flex h-screen overflow-hidden bg-surface-muted">

      {/* ── Sidebar (always visible on lg, togglable on mobile) ─────────── */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-30 transition-transform duration-200 lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Sidebar />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Main column ──────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto p-6">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center">
                <Spinner size="lg" className="text-primary-900" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
