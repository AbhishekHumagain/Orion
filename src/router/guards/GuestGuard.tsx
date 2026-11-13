import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/store";
import { hasSession } from "@/api/session";
import { ROUTES } from "@/lib/constants";

/** Redirects already-authenticated users away from guest-only pages (login, register). */
export function GuestGuard() {
  const { isAuthenticated, clearSession } = useAuthStore();

  // Signed in means the session can still be used or renewed — not merely that
  // the short-lived access token happens to be unexpired.
  if (isAuthenticated && hasSession()) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  // A persisted flag with no usable tokens behind it must not block the login page.
  if (isAuthenticated) {
    clearSession();
  }

  return <Outlet />;
}
