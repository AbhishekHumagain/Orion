import { useRef, useState } from "react";
import { CameraIcon, TrashIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useRemovePhoto, useUpdatePhoto } from "../hooks/useProfile";
import type { Profile } from "@/types";

interface Props {
  profile: Profile;
}

/**
 * Matches what the API accepts. SVG is excluded on purpose — it is a document that can
 * carry script, and an avatar has no need for it.
 */
const ACCEPT = "image/png,image/jpeg,image/webp";

/**
 * Ceiling on the file picked from disk, not on what gets uploaded: the image is
 * downscaled first, so a large photo is fine. This only guards against asking the
 * browser to decode something absurd.
 */
const MAX_SOURCE_BYTES = 20 * 1024 * 1024;

/** Identity summary and avatar management. */
export function ProfilePhotoCard({ profile }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const upload    = useUpdatePhoto();
  const remove    = useRemovePhoto();

  const displayName = profile.fullName || profile.username;
  const busy = upload.isPending || remove.isPending;

  const [localError, setLocalError] = useState<string | null>(null);

  const pick = (file: File | undefined) => {
    setLocalError(null);
    if (!file) return;

    if (file.size > MAX_SOURCE_BYTES) {
      setLocalError("That image is unusually large. Please choose one under 20 MB.");
      return;
    }

    upload.mutate(file);
  };

  return (
    <Card>
      <div className="flex items-center gap-5 flex-wrap">
        <Avatar name={displayName} src={profile.photoUrl ?? undefined} size="xl" />

        <div className="min-w-0 flex-1">
          <h2 className="heading-4 truncate">{displayName}</h2>
          <p className="body-sm truncate">{profile.email}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <Badge variant="primary">{profile.role}</Badge>
            <span className="text-xs text-slate-400">@{profile.username}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              // Reset so choosing the same file twice still fires a change event.
              e.target.value = "";
            }}
          />
          <Button
            variant="secondary"
            disabled={busy}
            loading={upload.isPending}
            leftIcon={<CameraIcon className="w-4 h-4" />}
            onClick={() => fileInput.current?.click()}
          >
            {profile.photoUrl ? "Change photo" : "Add photo"}
          </Button>

          {profile.photoUrl && (
            <Button
              variant="ghost"
              className="text-red-600 hover:bg-red-50"
              disabled={busy}
              loading={remove.isPending}
              title="Remove photo"
              onClick={() => remove.mutate()}
            >
              <TrashIcon className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {(localError || upload.isError) && (
        <p className="text-sm text-red-600 mt-4">
          {localError ??
            (upload.error instanceof Error
              ? upload.error.message
              : "The photo could not be uploaded.")}
        </p>
      )}
    </Card>
  );
}
