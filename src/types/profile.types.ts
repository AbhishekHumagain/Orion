// ─── Own profile ──────────────────────────────────────────────────────────────
// Every endpoint under /api/profile acts on the caller's own record, taken from the
// access token — none of them accepts a user id.

export type Localization = "English" | "Nepali";

/** GET /api/profile */
export interface Profile {
  userId:                     string;
  username:                   string;
  email:                      string;
  firstName:                  string | null;
  lastName:                   string | null;
  fullName:                   string;
  nickName:                   string | null;
  phoneNumber:                string | null;
  photoUrl:                   string | null;
  role:                       string;
  localization:               Localization;
  isEmailNotificationEnabled: boolean;
  isPushNotificationEnabled:  boolean;
  twoFactorEnabled:           boolean;
  isEmailConfirmed:           boolean;
}

/** PUT /api/profile — the name is mirrored to Keycloak so it survives re-login. */
export interface UpdateProfileRequest {
  firstName:    string;
  lastName:     string;
  nickName?:    string | null;
  phoneNumber?: string | null;
}

/** PUT /api/profile/preferences */
export interface UpdatePreferencesRequest {
  localization:               Localization;
  isEmailNotificationEnabled: boolean;
  isPushNotificationEnabled:  boolean;
}

/**
 * The avatar is uploaded as multipart form data to POST /api/profile/photo and removed
 * with DELETE, so neither needs a request body type. `Profile.photoUrl` holds the
 * API-relative path the image is served from.
 */

/** POST /api/profile/password */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword:     string;
}
