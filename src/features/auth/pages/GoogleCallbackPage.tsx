import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { authApi } from "@/api";
import { clearTokens, storeTokens } from "@/api/session";
import { Spinner } from "@/components/ui/Spinner";
import { ROLES, ROUTES } from "@/lib/constants";
import { normalizeUser, useAuthStore } from "@/store";
import { consumeGoogleState, googleRedirectUri } from "../google";

/**
 * Where Keycloak returns the browser after "Continue with Google": exchanges the
 * authorization code for a session, then moves on.
 */
export function GoogleCallbackPage() {
  const [params]  = useSearchParams();
  const navigate  = useNavigate();
  const [failed, setFailed] = useState<string | null>(null);

  // An authorization code works once. React runs effects twice in development, and the
  // second exchange would fail and overwrite the first one's success.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const code  = params.get("code");
    const state = params.get("state");

    // Checked before anything else, and before the code is used at all.
    if (!consumeGoogleState(state)) {
      setFailed("This sign-in link is not one this browser started. Please try again.");
      return;
    }
    if (!code) {
      setFailed(params.get("error_description") ?? "Google sign-in was cancelled.");
      return;
    }

    (async () => {
      try {
        const tokens = await authApi.googleCallback({ code, redirectUri: googleRedirectUri() });
        storeTokens(tokens);

        const user = normalizeUser(await authApi.getUserInfo(), tokens.access_token);
        useAuthStore.getState().setSession(tokens, user);

        toast.success(`Welcome, ${user.firstName}!`);
        navigate(user.role === ROLES.SUPER_ADMIN ? ROUTES.ADMIN : ROUTES.DASHBOARD, { replace: true });
      } catch {
        clearTokens();
        setFailed("Google sign-in could not be completed. Please try again.");
      }
    })();
  }, [params, navigate]);

  if (!failed) {
    return (
      <div className="flex flex-col items-center gap-3 py-8">
        <Spinner size="lg" className="text-primary-500" />
        <p className="text-sm text-slate-500">Signing you in…</p>
      </div>
    );
  }

  return (
    <div className="text-center py-4">
      <h1 className="text-lg font-semibold text-slate-900">Sign-in failed</h1>
      <p className="mt-2 text-sm text-slate-500">{failed}</p>
      <Link to={ROUTES.LOGIN} className="mt-5 inline-block text-sm font-semibold text-primary-600 hover:text-primary-700">
        Back to sign in
      </Link>
    </div>
  );
}
