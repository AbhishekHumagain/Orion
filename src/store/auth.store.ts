import { create } from "zustand";
import { persist } from "zustand/middleware";
import toast from "react-hot-toast";
import { clearTokens, onSessionEnded, storeTokens } from "@/api/session";
import { queryClient } from "@/lib/queryClient";
import type { AuthUser, KeycloakTokenResponse, OidcUserInfo, UserRole } from "@/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Extract the first matching app role from Keycloak claims.
 *  Keycloak's /userinfo endpoint returns roles as a flat top-level array.
 *  The JWT itself nests them under realm_access.roles.
 *  We check both so the same function works in either context.
 */
function extractRole(info: OidcUserInfo, tokenRoles: string[] = []): UserRole {
  // 1. Flat top-level roles[] — what /userinfo returns *if* a mapper adds it
  const flat = info.roles ?? [];
  // 2. Nested realm_access.roles — present when userinfo includes it
  const nested = info.realm_access?.roles ?? [];
  // 3. Roles decoded straight from the access-token JWT. Keycloak's /userinfo
  //    endpoint does NOT include realm roles by default, but the access token
  //    always carries realm_access.roles — so this is the reliable source.
  const all = [...flat, ...nested, ...tokenRoles];

  if (all.includes("SuperAdmin")) return "SuperAdmin";
  if (all.includes("Teacher"))    return "Teacher";
  return "Student";
}

/** Base64URL-decode a JWT payload segment. Returns null on any malformation. */
function decodeJwtPayload(token?: string | null): Record<string, unknown> | null {
  try {
    if (!token) return null;
    const payload = token.split(".")[1];
    if (!payload) return null;
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
}

/** Extract realm_access.roles from an access-token JWT. */
export function rolesFromToken(token?: string | null): string[] {
  const payload = decodeJwtPayload(token) as
    | { realm_access?: { roles?: string[] } }
    | null;
  return payload?.realm_access?.roles ?? [];
}

/** Map OIDC userinfo claims → normalized AuthUser stored in Zustand.
 *  Pass the access token so roles can be read from the JWT — the /userinfo
 *  response usually omits realm roles. */
export function normalizeUser(info: OidcUserInfo, accessToken?: string | null): AuthUser {
  return {
    id:         info.sub,
    username:   info.preferred_username,
    email:      info.email,
    firstName:  info.given_name,
    lastName:   info.family_name,
    role:       extractRole(info, rolesFromToken(accessToken)),
    avatarUrl:  info.picture,
  };
}

// ─── Store ────────────────────────────────────────────────────────────────────

interface AuthState {
  user:            AuthUser | null;
  isAuthenticated: boolean;

  /** Call after a successful login/refresh — persists tokens + user */
  setSession: (tokens: KeycloakTokenResponse, user: AuthUser) => void;

  /** Clear all auth state (logout / 401 unrecoverable) */
  clearSession: () => void;

  /** Partial update when user profile changes */
  updateUser: (partial: Partial<AuthUser>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user:            null,
      isAuthenticated: false,

      setSession: (tokens, user) => {
        // The tokens live in the session module only. They are replaced on every
        // refresh, so a second copy here would go stale within minutes.
        storeTokens(tokens);

        // Query keys are not per-user, so data cached for whoever was here before would
        // be served to this person as their own — documents, notifications, admin stats.
        if (get().user?.id !== user.id) queryClient.clear();

        set({ user, isAuthenticated: true });
      },

      clearSession: () => {
        clearTokens();
        // Nothing fetched for this user may outlive their session; see setSession.
        queryClient.clear();
        set({ user: null, isAuthenticated: false });
      },

      updateUser: (partial) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partial } : null,
        })),
    }),
    {
      name: "orion-auth",
      // Only non-sensitive user metadata is persisted here (in localStorage, the
      // zustand default). The tokens are kept by the session module, not this store.
      partialize: (state) => ({
        user:            state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// When the API layer finds the session is over — the refresh token expired or was
// revoked — forget the user. AuthGuard reacts to that by going to the sign-in page,
// remembering where they were so they return there afterwards.
onSessionEnded(() => {
  if (!useAuthStore.getState().isAuthenticated) return;
  useAuthStore.getState().clearSession();
  toast("Your session has expired. Please sign in again.", { id: "session-expired" });
});
