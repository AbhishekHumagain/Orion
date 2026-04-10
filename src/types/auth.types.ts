// ─── User roles (mapped from Keycloak realm roles) ────────────────────────────
export type UserRole = "Student" | "Teacher" | "SuperAdmin";

// ─── Login ────────────────────────────────────────────────────────────────────
// POST /api/auth/login
export interface LoginRequest {
  username: string;
  password: string;
}

// ─── Keycloak token response ──────────────────────────────────────────────────
// Returned by: POST /api/auth/login, POST /api/auth/refresh,
//              POST /api/auth/google/callback
export interface KeycloakTokenResponse {
  access_token:        string;
  refresh_token:       string;
  expires_in:          number;  // seconds
  refresh_expires_in:  number;
  token_type:          string;  // "Bearer"
  session_state?:      string;
  scope?:              string;
}

// ─── OIDC UserInfo ────────────────────────────────────────────────────────────
// Returned by: GET /api/auth/userinfo
export interface OidcUserInfo {
  sub:                string;       // Keycloak user ID (UUID)
  email:              string;
  email_verified:     boolean;
  name:               string;       // full name
  preferred_username: string;       // username
  given_name:         string;
  family_name:        string;
  // Keycloak may return roles in either (or both) of these shapes:
  realm_access?: {
    roles: string[];                // nested: e.g. { roles: ["Teacher", ...] }
  };
  roles?: string[];                 // flat top-level array (returned by /userinfo endpoint)
  picture?: string;
}

// ─── Normalized auth user stored in Zustand ───────────────────────────────────
export interface AuthUser {
  id:         string;       // from sub
  username:   string;       // from preferred_username
  email:      string;
  firstName:  string;
  lastName:   string;
  role:       UserRole;
  avatarUrl?: string;
}

// ─── Refresh ──────────────────────────────────────────────────────────────────
// POST /api/auth/refresh
export interface RefreshTokenRequest {
  refreshToken: string;
}

// ─── Logout ───────────────────────────────────────────────────────────────────
// POST /api/auth/logout → 204 No Content
export interface LogoutRequest {
  refreshToken: string;
}

// ─── Google OAuth ─────────────────────────────────────────────────────────────
// GET  /api/auth/google?redirectUri=...
export interface GoogleOAuthUrlResponse {
  url: string;
}

// POST /api/auth/google/callback
export interface GoogleCallbackRequest {
  code:        string;
  redirectUri: string;
}

// ─── API ProblemDetails error (RFC 7807) ─────────────────────────────────────
// Returned on 400/401/409/502 etc.
export interface ProblemDetails {
  type?:     string;
  title?:    string;
  status?:   number;
  detail?:   string;
  instance?: string;
  [key: string]: unknown;  // additionalProperties
}
