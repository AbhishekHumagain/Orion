import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { preferencesSchema, type PreferencesValues } from "@/lib/validators";
import { useUpdatePreferences } from "../hooks/useProfile";
import type { Profile } from "@/types";

interface Props {
  profile: Profile;
}

const languageOptions = [
  { value: "English", label: "English" },
  { value: "Nepali",  label: "नेपाली — Nepali" },
];

/** Language and notification preferences. Stored locally; no identity-provider counterpart. */
export function ProfilePreferencesForm({ profile }: Props) {
  const update = useUpdatePreferences();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<PreferencesValues>({
    resolver: zodResolver(preferencesSchema),
    values: {
      localization:               profile.localization,
      isEmailNotificationEnabled: profile.isEmailNotificationEnabled,
      isPushNotificationEnabled:  profile.isPushNotificationEnabled,
    },
  });

  useEffect(() => {
    if (update.isSuccess) reset(undefined, { keepValues: true });
  }, [update.isSuccess, reset]);

  return (
    <Card variant="bordered">
      <Card.Title>Preferences</Card.Title>
      <p className="body-sm text-slate-400 mt-1 mb-5">
        How Orion speaks to you, and when it gets in touch.
      </p>

      <form onSubmit={handleSubmit((v) => update.mutate(v))} className="space-y-4" noValidate>
        <Select
          {...register("localization")}
          label="Language"
          options={languageOptions}
          error={errors.localization?.message}
        />

        <fieldset className="space-y-3">
          <legend className="label mb-1">Notifications</legend>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              {...register("isEmailNotificationEnabled")}
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm text-slate-700">
              Email notifications
              <span className="block text-xs text-slate-400">
                Progress summaries and announcements.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              {...register("isPushNotificationEnabled")}
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm text-slate-700">
              Push notifications
              <span className="block text-xs text-slate-400">
                In-app alerts while you're signed in.
              </span>
            </span>
          </label>
        </fieldset>

        <div className="flex justify-end">
          <Button type="submit" loading={update.isPending} disabled={!isDirty}>
            Save preferences
          </Button>
        </div>
      </form>
    </Card>
  );
}
