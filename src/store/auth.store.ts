import { create } from "zustand";
import { persist } from "zustand/middleware";
import { TOKEN_KEY, REFRESH_KEY } from "@/api/client";
import type { AuthUser, KeycloakTokenResponse, OidcUserInfo, UserRole } from "@/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Extract the first matching app role from Keycloak realm_access.roles */
function extractRole(roles: string[]): UserRole {
  if (roles.includes("SuperAdmin")) return "SuperAdmin";
  if (roles.includes("Teacher"))    return "Teacher";
  return "Student";
}

/**
 * Returns true if the JWT stored in localStorage is still valid
 * (i.e. the `exp` claim is in the future with a 30-second buffer).
 * Returns false if the token is missing, malformed, or expired.
 */
export function isTokenValid(): boolean {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return false;
    // JWT is three Base64URL segments separated by "."
    const payload = token.split(".")[1];
    if (!payload) return false;
    const { exp } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    if (!exp) return false;
    // 30-second buffer so we don't use a token that expires mid-request
    return Date.now() < (exp - 30) * 1000;
  } catch {
    return false;
  }
}

/** Map OIDC userinfo claims → normalized AuthUser stored in Zustand */
export function normalizeUser(info: OidcUserInfo): AuthUser {
  return {
    id:         info.sub,
    username:   info.preferred_username,
    email:      info.email,
    firstName:  info.given_name,
    lastName:   info.family_name,
    role:       extractRole(info.realm_access?.roles ?? []),
    avatarUrl:  info.picture,
  };
}

// ─── Store ────────────────────────────────────────────────────────────────────

interface AuthState {
  user:            AuthUser | null;
  accessToken:     string | null;
  refreshToken:    string | null;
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
    (set) => ({
      user:            null,
      accessToken:     null,
      refreshToken:    null,
      isAuthenticated: false,

      setSession: (tokens, user) => {
        // Keep tokens in localStorage so the Axios interceptor can read them
        localStorage.setItem(TOKEN_KEY,   tokens.access_token);
        localStorage.setItem(REFRESH_KEY, tokens.refresh_token);
        set({
          user,
          accessToken:     tokens.access_token,
          refreshToken:    tokens.refresh_token,
          isAuthenticated: true,
        });
      },

      clearSession: () => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
      },

      updateUser: (partial) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partial } : null,
        })),
    }),
    {
      name: "orion-auth",
      // Only persist non-sensitive user metadata in sessionStorage
      // Actual tokens live in localStorage (managed above)
      partialize: (state) => ({
        user:            state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
