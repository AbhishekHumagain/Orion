import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { profileApi } from "@/api";
import { QK } from "@/lib/constants";
import { useAuthStore } from "@/store";
import { downscaleImage } from "@/lib/image";
import type {
  ChangePasswordRequest,
  Profile,
  UpdatePreferencesRequest,
  UpdateProfileRequest,
} from "@/types";

/** The signed-in user's profile. */
export function useProfile() {
  return useQuery({
    queryKey: QK.profile.me,
    queryFn:  profileApi.get,
    staleTime: 60_000,
  });
}

/**
 * Pushes the saved profile into the cache and the auth store together.
 * <p>
 * The header and sidebar read the display name and avatar from the auth store, which is
 * populated from the access token at sign-in. Without this the saved name would not
 * appear anywhere outside this page until the next login.
 */
function useApplySavedProfile() {
  const queryClient = useQueryClient();
  const updateUser  = useAuthStore((s) => s.updateUser);

  return (profile: Profile) => {
    queryClient.setQueryData(QK.profile.me, profile);
    updateUser({
      firstName: profile.firstName ?? "",
      lastName:  profile.lastName ?? "",
      avatarUrl: profile.photoUrl ?? undefined,
    });
  };
}

export function useUpdateProfile() {
  const apply = useApplySavedProfile();

  return useMutation({
    mutationFn: (body: UpdateProfileRequest) => profileApi.update(body),
    onSuccess: (profile) => {
      apply(profile);
      toast.success("Profile updated.");
    },
  });
}

export function useUpdatePreferences() {
  const apply = useApplySavedProfile();

  return useMutation({
    mutationFn: (body: UpdatePreferencesRequest) => profileApi.updatePreferences(body),
    onSuccess: (profile) => {
      apply(profile);
      toast.success("Preferences saved.");
    },
  });
}

/**
 * Shrinks the chosen image, then uploads it.
 *
 * Downscaling client-side keeps a phone photo from travelling at full size and landing
 * in the database that way; the server still enforces its own type and size rules.
 */
export function useUpdatePhoto() {
  const apply = useApplySavedProfile();

  return useMutation({
    mutationFn: async (file: File) => profileApi.uploadPhoto(await downscaleImage(file)),
    onSuccess: (profile) => {
      apply(profile);
      toast.success("Photo updated.");
    },
  });
}

export function useRemovePhoto() {
  const apply = useApplySavedProfile();

  return useMutation({
    mutationFn: () => profileApi.removePhoto(),
    onSuccess: (profile) => {
      apply(profile);
      toast.success("Photo removed.");
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: ChangePasswordRequest) => profileApi.changePassword(body),
    // Nothing is cached about the password, and the existing session stays valid,
    // so there is nothing to invalidate here.
    onSuccess: () => toast.success("Password changed."),
  });
}
