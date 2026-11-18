import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { featuresApi } from "@/api";
import { QK } from "@/lib/constants";
import type { FeatureFlag, PlatformFeature, SetFeatureFlagRequest } from "@/types";

/** Every feature with its setting per role. */
export function useFeatureFlags() {
  return useQuery({
    queryKey: QK.admin.features,
    queryFn:  () => featuresApi.all(),
  });
}

/** Switch a feature on or off for students and teachers. */
export function useSetFeatureFlag() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ feature, ...body }: { feature: PlatformFeature } & SetFeatureFlagRequest) =>
      featuresApi.set(feature, body),

    // The switch moves the moment it is clicked; a failure puts it back.
    onMutate: async ({ feature, studentEnabled, teacherEnabled }) => {
      await qc.cancelQueries({ queryKey: QK.admin.features });
      const previous = qc.getQueryData<FeatureFlag[]>(QK.admin.features);

      qc.setQueryData<FeatureFlag[]>(QK.admin.features, (flags) =>
        flags?.map((f) => (f.feature === feature ? { ...f, studentEnabled, teacherEnabled } : f)));

      return { previous };
    },
    onError: (_error, _vars, context) => {
      qc.setQueryData(QK.admin.features, context?.previous);
      toast.error("Could not change the setting. Please try again.");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: QK.admin.features });
      qc.invalidateQueries({ queryKey: QK.features.mine });
    },
  });
}
