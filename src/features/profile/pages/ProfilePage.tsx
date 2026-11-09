import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { ProfilePhotoCard } from "../components/ProfilePhotoCard";
import { ProfileDetailsForm } from "../components/ProfileDetailsForm";
import { ProfilePreferencesForm } from "../components/ProfilePreferencesForm";
import { ChangePasswordForm } from "../components/ChangePasswordForm";
import { useProfile } from "../hooks/useProfile";

/**
 * The signed-in user's own profile.
 *
 * Everything here acts on the caller's own record — the API offers no way to address
 * another user from these endpoints. Administrative user management lives under /admin.
 */
export function ProfilePage() {
  const { data: profile, isLoading, isError } = useProfile();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center py-16">
        <Spinner />
        <p className="body-sm mt-3">Loading your profile…</p>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="max-w-2xl">
        <h1 className="heading-2 mb-6">Profile</h1>
        <Card variant="bordered">
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon className="w-6 h-6 text-amber-500 shrink-0" />
            <div>
              <Card.Title>We couldn't load your profile</Card.Title>
              <p className="body-sm text-slate-400 mt-1">
                Please refresh the page. If it keeps happening, sign out and back in.
              </p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="heading-2">Profile</h1>
        <p className="body-sm text-slate-500 mt-1">
          Manage your details, photo, preferences and password.
        </p>
      </div>

      <ProfilePhotoCard profile={profile} />
      <ProfileDetailsForm profile={profile} />
      <ProfilePreferencesForm profile={profile} />
      <ChangePasswordForm />
    </div>
  );
}
