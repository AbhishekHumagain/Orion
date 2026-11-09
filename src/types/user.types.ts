import type { UserRole } from "./auth.types";

// ─── Registration ─────────────────────────────────────────────────────────────
// POST /api/users/students  →  RegisterStudentRequest
// POST /api-bo/users/teachers  →  RegisterTeacherRequest (administrators only)
// Both share the same shape in Static.API

export interface RegisterUserRequest {
  username:  string;
  email:     string;
  firstName: string;
  lastName:  string;
  password:  string;
}

// Alias for clarity at call sites
export type RegisterStudentRequest = RegisterUserRequest;
export type RegisterTeacherRequest = RegisterUserRequest;

// ─── Back-office user (GET /api-bo/users) ────────────────────────────────────
export interface BoUser {
  id:        string;
  username:  string;
  email:     string;
  firstName: string;
  lastName:  string;
  roles:     UserRole[];
  enabled:   boolean;
  createdAt?: string;
}

// ─── Profile (derived client-side from OIDC userinfo) ────────────────────────
export interface UserProfile {
  id:         string;
  username:   string;
  email:      string;
  firstName:  string;
  lastName:   string;
  role:       UserRole;
  avatarUrl?: string;
}

// ─── File upload ─────────────────────────────────────────────────────────────
// POST /api/fileupload/uploadimage → boolean (success)
export interface UploadImageResponse {
  success: boolean;
  url?:    string;
}
