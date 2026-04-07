import { apiClient } from "./client";
import type {
  LoginRequest,
  KeycloakTokenResponse,
  RefreshTokenRequest,
  LogoutRequest,
  OidcUserInfo,
  GoogleCallbackRequest,
} from "@/types";

// ─── Auth API — maps directly to Static.API endpoints ────────────────────────

export const authApi = {
  /**
   * POST /api/auth/login
   * Authenticate with username + password.
   * Returns Keycloak access + refresh tokens.
   */
  login: (body: LoginRequest) =>
    apiClient
      .post<KeycloakTokenResponse>("/auth/login", body)
      .then((r) => r.data),

  /**
   * POST /api/auth/refresh
   * Exchange a refresh token for a new access + refresh token pair.
   */
  refresh: (body: RefreshTokenRequest) =>
    apiClient
      .post<KeycloakTokenResponse>("/auth/refresh", { refreshToken: body.refreshToken })
      .then((r) => r.data),

  /**
   * POST /api/auth/logout
   * Revoke the session by invalidating the refresh token.
   * Returns 204 No Content on success.
   */
  logout: (refreshToken: string) =>
    apiClient
      .post<void>("/auth/logout", { refreshToken } satisfies LogoutRequest)
      .then((r) => r.data),

  /**
   * GET /api/auth/userinfo
   * Retrieve OIDC user-info claims using the caller's Bearer token.
   */
  getUserInfo: () =>
    apiClient
      .get<OidcUserInfo>("/auth/userinfo")
      .then((r) => r.data),

  /**
   * GET /api/auth/google?redirectUri=...
   * Get the Google OAuth authorization URL.
   * Open in browser to start Google login flow.
   */
  getGoogleAuthUrl: (redirectUri: string) =>
    apiClient
      .get<string>("/auth/google", { params: { redirectUri } })
      .then((r) => r.data),

  /**
   * POST /api/auth/google/callback
   * Exchange the Google OAuth authorization code for Keycloak tokens.
   */
  googleCallback: (body: GoogleCallbackRequest) =>
    apiClient
      .post<KeycloakTokenResponse>("/auth/google/callback", body)
      .then((r) => r.data),

  /**
   * POST /api/auth/forgot-password
   * Send a password-reset email to the given address.
   * Returns 204 No Content on success.
   */
  forgotPassword: (email: string) =>
    apiClient
      .post<void>("/auth/forgot-password", { email })
      .then((r) => r.data),
};
