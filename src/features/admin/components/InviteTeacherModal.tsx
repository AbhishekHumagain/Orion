import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ClipboardDocumentIcon, CheckIcon } from "@heroicons/react/24/outline";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { inviteTeacherSchema, type InviteTeacherValues } from "@/lib/validators";
import { useCreateInvitation } from "../hooks/useInvitations";
import type { TeacherInvitationIssued } from "@/types";

interface Props {
  open:    boolean;
  onClose: () => void;
}

/**
 * Invite someone to create a teacher account.
 *
 * After a successful send the form is replaced by the acceptance link rather than
 * closing: when no mail server is configured the invitation is still valid, and this is
 * the admin's only chance to copy the link. The link is shown either way, since a
 * "delivered" result is no guarantee the message arrived.
 */
export function InviteTeacherModal({ open, onClose }: Props) {
  const createInvitation = useCreateInvitation();
  const [issued, setIssued] = useState<TeacherInvitationIssued | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteTeacherValues>({ resolver: zodResolver(inviteTeacherSchema) });

  const close = () => {
    reset();
    setIssued(null);
    setCopied(false);
    onClose();
  };

  const submit = (values: InviteTeacherValues) =>
    createInvitation.mutate(
      {
        email:     values.email.trim(),
        firstName: values.firstName?.trim() || null,
        lastName:  values.lastName?.trim() || null,
        note:      values.note?.trim() || null,
      },
      { onSuccess: setIssued },
    );

  const copyLink = async () => {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.acceptUrl);
      setCopied(true);
    } catch {
      // Clipboard access can be refused (insecure context, denied permission). The
      // link stays selectable on screen, so there is nothing to recover from.
      setCopied(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={issued ? "Invitation created" : "Invite a teacher"}
      footer={
        issued ? (
          <Button onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={close}>Cancel</Button>
            <Button
              onClick={handleSubmit(submit)}
              loading={createInvitation.isPending}
            >
              Send invitation
            </Button>
          </>
        )
      }
    >
      {issued ? (
        <div className="space-y-4">
          {issued.emailSent ? (
            <p className="body-sm">
              An invitation email is on its way to{" "}
              <span className="font-medium text-slate-800">{issued.invitation.email}</span>.
            </p>
          ) : (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
              <p className="text-sm text-amber-900">
                The invitation is valid, but the email could not be sent. Share this link
                with {issued.invitation.email} yourself.
              </p>
              {issued.deliveryDetail && (
                <p className="mt-1 text-xs text-amber-700">{issued.deliveryDetail}</p>
              )}
            </div>
          )}

          <div>
            <p className="label mb-1">Invitation link</p>
            <div className="flex items-stretch gap-2">
              <code className="flex-1 min-w-0 break-all rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">
                {issued.acceptUrl}
              </code>
              <Button
                variant="secondary"
                onClick={copyLink}
                leftIcon={copied
                  ? <CheckIcon className="w-4 h-4" />
                  : <ClipboardDocumentIcon className="w-4 h-4" />}
              >
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <p className="body-sm text-slate-400 mt-2">
              Works once, and expires{" "}
              {new Date(issued.invitation.expiresAt).toLocaleString()}.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
          <Input
            {...register("email")}
            label="Email address"
            type="email"
            placeholder="teacher@school.edu"
            autoComplete="off"
            helperText="This becomes the account's email address and cannot be changed by the invitee."
            error={errors.email?.message}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              {...register("firstName")}
              label="First name"
              placeholder="Jane"
              error={errors.firstName?.message}
            />
            <Input
              {...register("lastName")}
              label="Last name"
              placeholder="Doe"
              error={errors.lastName?.message}
            />
          </div>

          <Textarea
            {...register("note")}
            label="Note (optional)"
            rows={2}
            placeholder="Which department, who asked for this…"
            helperText="Only visible to administrators."
            error={errors.note?.message}
          />
        </form>
      )}
    </Modal>
  );
}
