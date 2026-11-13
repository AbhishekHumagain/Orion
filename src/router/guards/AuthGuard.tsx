import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store";
import { hasSession } from "@/api/session";
import { ROUTES } from "@/lib/constants";

/** Redirects unauthenticated users to /login, preserving intended destination. */
export function AuthGuard() {
  const { isAuthenticated, clearSession } = useAuthStore();
  const location = useLocation();

  // isAuthenticated is persisted, so it can outlive the tokens. The session is over
  // only when it can no longer be renewed: an expired access token on its own is
  // routine, and the API client refreshes it on the next request.
  if (!isAuthenticated || !hasSession()) {
    // Clear stale session so the user lands on a clean login page
    if (isAuthenticated) clearSession();
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  return <Outlet />;
}
