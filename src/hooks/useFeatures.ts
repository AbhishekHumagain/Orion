import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { featuresApi } from "@/api";
import { QK } from "@/lib/constants";
import { useAuthStore } from "@/store";
import type { PlatformFeature } from "@/types";

/**
 * Which platform features are switched on for the signed-in user.
 *
 * `isEnabled` answers true until the settings have loaded, and if they fail to load:
 * the API enforces the setting on every request, so the worst a wrong guess here can do
 * is show a link to a page that then says the feature is off. Guessing "off" would
 * instead hide the whole app behind a failed request.
 */
export function useFeatures() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const query = useQuery({
    queryKey: QK.features.mine,
    queryFn:  () => featuresApi.mine(),
    enabled:  isAuthenticated,
    // An administrator's change should reach people without a reload, but not by polling.
    staleTime:            60_000,
    refetchOnWindowFocus: true,
  });

  // Stable between renders so it can sit in dependency lists without re-running them.
  const isEnabled = useMemo(() => {
    const off = new Set(query.data?.filter((f) => !f.enabled).map((f) => f.feature));
    return (feature: PlatformFeature) => !off.has(feature);
  }, [query.data]);

  // For data requests: wait until the settings are known. `isEnabled` alone says yes while
  // they are still loading, which is right for showing a link but would send a request
  // for a switched-off feature straight into a 403.
  const settled  = !query.isLoading;
  const canFetch = useMemo(
    () => (feature: PlatformFeature) => settled && isEnabled(feature),
    [settled, isEnabled],
  );

  return { isLoading: query.isLoading, isEnabled, canFetch };
}
