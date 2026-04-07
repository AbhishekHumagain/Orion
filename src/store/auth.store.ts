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
