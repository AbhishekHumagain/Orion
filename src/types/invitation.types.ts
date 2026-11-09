// ─── Teacher invitations ──────────────────────────────────────────────────────
// Teachers cannot self-register. An administrator issues an invitation; the invitee
// redeems its single-use token to create their account.

export type TeacherInvitationStatus = "Pending" | "Accepted" | "Revoked";

/** An invitation as listed on the admin screen (GET /api-bo/teacher-invitations). */
export interface TeacherInvitation {
  id:               string;
  email:            string;
  firstName:        string | null;
  lastName:         string | null;
  status:           TeacherInvitationStatus;
  expiresAt:        string;
  /** Derived server-side: still Pending but past its expiry. */
  isExpired:        boolean;
  acceptedAt:       string | null;
  lastSentAt:       string | null;
  sendCount:        number;
  note:             string | null;
  creationTime:     string;
  invitedByUserId:  string | null;
}

/**
 * Returned when an invitation is created or resent.
 * `acceptUrl` is included so the admin can share the link themselves when email
 * delivery is unavailable — check `emailSent` before relying on the email.
 */
export interface TeacherInvitationIssued {
  invitation:     TeacherInvitation;
  acceptUrl:      string;
  emailSent:      boolean;
  deliveryDetail: string | null;
}

/** What the invitee sees before redeeming (GET /api/invitations/{token}). */
export interface InvitationPreview {
  email:     string;
  firstName: string | null;
  lastName:  string | null;
  expiresAt: string;
}

/** POST /api-bo/teacher-invitations */
export interface CreateInvitationRequest {
  email:      string;
  firstName?: string | null;
  lastName?:  string | null;
  note?:      string | null;
}

/** POST /api/invitations/{token}/accept — the email comes from the invitation, not here. */
export interface AcceptInvitationRequest {
  username:  string;
  firstName: string;
  lastName:  string;
  password:  string;
}

/** POST /api-bo/users/teachers — admin creates a teacher directly. */
export interface CreateTeacherRequest {
  username:  string;
  email:     string;
  firstName: string;
  lastName:  string;
  password:  string;
}

/** Filters for the admin list. */
export interface InvitationListParams {
  status?:      TeacherInvitationStatus;
  onlyExpired?: boolean;
  search?:      string;
}

export interface InvitationsResponse {
  data:  TeacherInvitation[];
  total: number;
}
