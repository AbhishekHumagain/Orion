import { Navigate, Outlet, useLocation, type Location } from "react-router-dom";
import { useAuthStore } from "@/store";
import { hasSession } from "@/api/session";
import { ROUTES } from "@/lib/constants";

/** Redirects already-authenticated users away from guest-only pages (login, register). */
export function GuestGuard() {
  const { isAuthenticated, clearSession } = useAuthStore();
  const location = useLocation();

  // Signed in means the session can still be used or renewed — not merely that
  // the short-lived access token happens to be unexpired.
  if (isAuthenticated && hasSession()) {
    // This also fires the moment a sign-in succeeds, so it has to agree with where
    // the sign-in sends people: back to the page AuthGuard turned them away from.
    const from = (location.state as { from?: Location } | null)?.from;
    return <Navigate to={from ?? ROUTES.DASHBOARD} replace />;
  }

  // A persisted flag with no usable tokens behind it must not block the login page.
  if (isAuthenticated) {
    clearSession();
  }

  return <Outlet />;
}
