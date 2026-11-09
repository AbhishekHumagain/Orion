import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { changePasswordSchema, type ChangePasswordValues } from "@/lib/validators";
import { useChangePassword } from "../hooks/useProfile";

/**
 * Changes the signed-in user's password.
 *
 * The current password is required even though the session is already authenticated:
 * being signed in on this device is not proof of ownership, and without it a borrowed
 * session could lock the owner out.
 */
export function ChangePasswordForm() {
  const change = useChangePassword();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema) });

  const submit = (values: ChangePasswordValues) =>
    change.mutate(
      {
        currentPassword: values.currentPassword,
        newPassword:     values.newPassword,
      },
      // Cleared on success so the new password isn't left sitting in the form.
      { onSuccess: () => reset() },
    );

  return (
    <Card variant="bordered">
      <Card.Title>Password</Card.Title>
      <p className="body-sm text-slate-400 mt-1 mb-5">
        Your current password is required. Other devices stay signed in.
      </p>

      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <Input
          {...register("currentPassword")}
          label="Current password"
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          required
        />

        <Input
          {...register("newPassword")}
          label="New password"
          type="password"
          autoComplete="new-password"
          helperText="At least 8 characters."
          error={errors.newPassword?.message}
          required
        />

        <Input
          {...register("confirmNewPassword")}
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmNewPassword?.message}
          required
        />

        <div className="flex justify-end">
          <Button type="submit" loading={change.isPending}>
            Change password
          </Button>
        </div>
      </form>
    </Card>
  );
}
