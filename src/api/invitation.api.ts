import { apiClient, API_ORIGIN } from "./client";
import type {
  AcceptInvitationRequest,
  CreateInvitationRequest,
  CreateTeacherRequest,
  InvitationListParams,
  InvitationPreview,
  InvitationsResponse,
  TeacherInvitationIssued,
} from "@/types";

// Admin routes live under /api-bo, which sits beside /api rather than under it, so they
// need an absolute URL to bypass apiClient's `${BASE_URL}/api` baseURL.
const BO = `${API_ORIGIN}/api-bo`;

/**
 * Public invitation endpoints. Anonymous by necessity — the invitee has no account yet,
 * and the token in the link is the credential.
 */
export const invitationsApi = {
  /**
   * GET /api/invitations/{token}
   * Who the invitation is for. 404 for any token that cannot be redeemed — the server
   * deliberately does not distinguish unknown from expired, revoked or already used.
   */
  preview: (token: string) =>
    apiClient
      .get<InvitationPreview>(`/invitations/${encodeURIComponent(token)}`)
      .then((r) => r.data),

  /**
   * POST /api/invitations/{token}/accept
   * Creates the teacher account. The email is taken from the invitation, never from here.
   */
  accept: (token: string, body: AcceptInvitationRequest) =>
    apiClient
      .post<{ userId: string; role: string }>(
        `/invitations/${encodeURIComponent(token)}/accept`,
        body,
      )
      .then((r) => r.data),
};

/** Administrator-only invitation management. Requires the SuperAdmin role. */
export const boInvitationsApi = {
  /** GET /api-bo/teacher-invitations */
  getAll: (params?: InvitationListParams) =>
    apiClient
      .get<InvitationsResponse>(`${BO}/teacher-invitations`, { params })
      .then((r) => r.data),

  /**
   * POST /api-bo/teacher-invitations
   * Issues the invitation and emails the link. The response also carries `acceptUrl`
   * and `emailSent`, so the admin can copy the link when email is not configured.
   */
  create: (body: CreateInvitationRequest) =>
    apiClient
      .post<TeacherInvitationIssued>(`${BO}/teacher-invitations`, body)
      .then((r) => r.data),

  /**
   * POST /api-bo/teacher-invitations/{id}/resend
   * Issues a fresh token and expiry, invalidating any earlier link.
   */
  resend: (invitationId: string) =>
    apiClient
      .post<TeacherInvitationIssued>(`${BO}/teacher-invitations/${invitationId}/resend`)
      .then((r) => r.data),

  /** POST /api-bo/teacher-invitations/{id}/revoke */
  revoke: (invitationId: string) =>
    apiClient
      .post<void>(`${BO}/teacher-invitations/${invitationId}/revoke`)
      .then((r) => r.data),

  /** POST /api-bo/users/teachers — create a teacher outright, without an invitation. */
  createTeacher: (body: CreateTeacherRequest) =>
    apiClient
      .post<{ userId: string; role: string }>(`${BO}/users/teachers`, body)
      .then((r) => r.data),
};
