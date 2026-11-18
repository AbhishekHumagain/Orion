import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { boInvitationsApi } from "@/api";
import { QK } from "@/lib/constants";
import type {
  CreateInvitationRequest,
  CreateTeacherRequest,
  InvitationListParams,
  TeacherInvitationIssued,
} from "@/types";

/** Teacher invitations for the admin screen. */
export function useInvitations(params?: InvitationListParams) {
  return useQuery({
    queryKey: QK.invitations.all(params),
    queryFn:  () => boInvitationsApi.getAll(params),
  });
}

/**
 * Tells the admin what happened to the email.
 * <p>
 * Delivery is reported rather than assumed: when no mail server is configured the
 * invitation is still valid, and the admin has to know to copy the link instead of
 * waiting for an email that will never arrive.
 */
function reportDelivery(issued: TeacherInvitationIssued, verb: string) {
  if (issued.emailSent) {
    toast.success(`Invitation ${verb} to ${issued.invitation.email}.`);
  } else {
    toast(
      `Invitation ${verb}, but the email could not be sent. Copy the link and share it yourself.`,
      { icon: "⚠️", duration: 8000 },
    );
  }
}

export function useCreateInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateInvitationRequest) => boInvitationsApi.create(body),
    onSuccess: (issued) => {
      reportDelivery(issued, "sent");
      void queryClient.invalidateQueries({ queryKey: ["invitations"] });
    },
  });
}

export function useResendInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) => boInvitationsApi.resend(invitationId),
    onSuccess: (issued) => {
      reportDelivery(issued, "resent");
      void queryClient.invalidateQueries({ queryKey: ["invitations"] });
    },
  });
}

export function useRevokeInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) => boInvitationsApi.revoke(invitationId),
    onSuccess: () => {
      toast.success("Invitation revoked. Its link no longer works.");
      void queryClient.invalidateQueries({ queryKey: ["invitations"] });
    },
  });
}

/** Creating a teacher outright, with an admin-set password and no invitation. */
export function useCreateTeacher() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateTeacherRequest) => boInvitationsApi.createTeacher(body),
    onSuccess: () => {
      toast.success("Teacher account created.");
      // The new account belongs in User Management and in the dashboard's counts.
      void queryClient.invalidateQueries({ queryKey: QK.admin.users });
      void queryClient.invalidateQueries({ queryKey: QK.admin.stats });
    },
  });
}
