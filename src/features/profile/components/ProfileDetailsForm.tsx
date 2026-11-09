import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { profileDetailsSchema, type ProfileDetailsValues } from "@/lib/validators";
import { useUpdateProfile } from "../hooks/useProfile";
import type { Profile } from "@/types";

interface Props {
  profile: Profile;
}

/** Name, nickname and phone number. */
export function ProfileDetailsForm({ profile }: Props) {
  const update = useUpdateProfile();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileDetailsValues>({
    resolver: zodResolver(profileDetailsSchema),
    values: {
      firstName:   profile.firstName ?? "",
      lastName:    profile.lastName ?? "",
      nickName:    profile.nickName ?? "",
      phoneNumber: profile.phoneNumber ?? "",
    },
  });

  // After a save the server's copy becomes the new baseline, so the form stops
  // reporting itself as dirty and the Save button settles.
  useEffect(() => {
    if (update.isSuccess) reset(undefined, { keepValues: true });
  }, [update.isSuccess, reset]);

  const submit = (values: ProfileDetailsValues) =>
    update.mutate({
      firstName:   values.firstName,
      lastName:    values.lastName,
      nickName:    values.nickName?.trim() || null,
      phoneNumber: values.phoneNumber?.trim() || null,
    });

  return (
    <Card variant="bordered">
      <Card.Title>Your details</Card.Title>
      <p className="body-sm text-slate-400 mt-1 mb-5">
        Your name is also updated with the sign-in provider, so it stays consistent
        everywhere.
      </p>

      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <div className="grid sm:grid-cols-2 gap-3">
          <Input
            {...register("firstName")}
            label="First name"
            autoComplete="given-name"
            error={errors.firstName?.message}
            required
          />
          <Input
            {...register("lastName")}
            label="Last name"
            autoComplete="family-name"
            error={errors.lastName?.message}
            required
          />
        </div>

        <Input
          {...register("nickName")}
          label="Nickname"
          placeholder="How you'd like to be addressed"
          helperText="Optional, and must be unique across Orion."
          error={errors.nickName?.message}
        />

        <Input
          {...register("phoneNumber")}
          label="Phone number"
          type="tel"
          placeholder="+1 555 0100"
          autoComplete="tel"
          error={errors.phoneNumber?.message}
        />

        <div className="flex justify-end">
          <Button type="submit" loading={update.isPending} disabled={!isDirty}>
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}
