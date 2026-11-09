import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { invitationsApi } from "@/api";
import { QK, ROUTES } from "@/lib/constants";
import { acceptInviteSchema, type AcceptInviteValues } from "@/lib/validators";
import { useAcceptInvite } from "../hooks/useAuth";

/**
 * Redeems a teacher invitation.
 *
 * Public by necessity — the invitee has no account yet, and the token in the URL is the
 * credential. The email is fixed by the invitation and shown read-only; only the
 * username, name and password are chosen here.
 */
export function AcceptInvitePage() {
  const { token = "" } = useParams<{ token: string }>();
  const accept = useAcceptInvite(token);

  const {
    data: invitation,
    isLoading,
    isError,
  } = useQuery({
    queryKey: QK.invitations.preview(token),
    queryFn:  () => invitationsApi.preview(token),
    enabled:  token.length > 0,
    // A token is single-use: retrying a rejection cannot turn it into a valid one.
    retry: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AcceptInviteValues>({ resolver: zodResolver(acceptInviteSchema) });

  // Names are prefilled from the invitation once it loads, and stay editable — the
  // admin may have typed them from memory.
  useEffect(() => {
    if (invitation) {
      reset({
        username:        "",
        firstName:       invitation.firstName ?? "",
        lastName:        invitation.lastName ?? "",
        password:        "",
        confirmPassword: "",
      });
    }
  }, [invitation, reset]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center py-10">
        <Spinner />
        <p className="body-sm mt-3">Checking your invitation…</p>
      </div>
    );
  }

  // One message for every failure, matching the server: it does not distinguish an
  // unknown token from an expired, revoked or already-used one.
  if (isError || !invitation) {
    return (
      <div className="text-center py-6">
        <ExclamationTriangleIcon className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <h2 className="heading-3 mb-2">This invitation isn't valid</h2>
        <p className="body-sm mb-6">
          The link may have expired, already been used, or been withdrawn. Ask your
          administrator to send you a new one.
        </p>
        <Link to={ROUTES.LOGIN}>
          <Button variant="secondary">Back to sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="heading-3 mb-1">Create your teacher account</h2>
      <p className="body-sm mb-6">
        You were invited as{" "}
        <span className="font-medium text-slate-800">{invitation.email}</span>. Choose a
        username and password to finish.
      </p>

      <form onSubmit={handleSubmit((v) => accept.mutate(v))} className="space-y-4" noValidate>
        <Input
          label="Email address"
          value={invitation.email}
          readOnly
          disabled
          helperText="Set by your invitation and cannot be changed here."
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            {...register("firstName")}
            label="First name"
            placeholder="Jane"
            autoComplete="given-name"
            error={errors.firstName?.message}
            required
          />
          <Input
            {...register("lastName")}
            label="Last name"
            placeholder="Doe"
            autoComplete="family-name"
            error={errors.lastName?.message}
            required
          />
        </div>

        <Input
          {...register("username")}
          label="Username"
          placeholder="jane_doe"
          autoComplete="username"
          helperText="Letters, numbers, dots, hyphens and underscores only."
          error={errors.username?.message}
          required
        />

        <Input
          {...register("password")}
          label="Password"
          type="password"
          autoComplete="new-password"
          helperText="At least 8 characters."
          error={errors.password?.message}
          required
        />

        <Input
          {...register("confirmPassword")}
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          required
        />

        <Button type="submit" fullWidth loading={accept.isPending}>
          Create account
        </Button>
      </form>

      <p className="body-sm text-center mt-6">
        Already have an account?{" "}
        <Link to={ROUTES.LOGIN} className="text-indigo-600 hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
