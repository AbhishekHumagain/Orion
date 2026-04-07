import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/store";
import { ROUTES } from "@/lib/constants";

/** Redirects already-authenticated users away from guest-only pages (login, register). */
export function GuestGuard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (isAuthenticated) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}
