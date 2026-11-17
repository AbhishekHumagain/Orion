import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { moderationApi } from "@/api";
import { QK } from "@/lib/constants";
import type { ModeratedContent, ModerationListParams } from "@/types";

/** Content from every feature, filtered and paged by the server. */
export function useModerationContent(params: ModerationListParams) {
  return useQuery({
    queryKey: QK.admin.moderation(params),
    queryFn:  () => moderationApi.list(params),
    // Keeps the current rows on screen while the next page or filter loads.
    placeholderData: keepPreviousData,
  });
}

/**
 * Plain-text preview of one piece of content.
 *
 * `enabled` is separate from `item` so a closing dialog can go on showing what it
 * loaded without asking for it again — by then the content may have been deleted.
 */
export function useModerationPreview(item: ModeratedContent | null, enabled: boolean) {
  return useQuery({
    queryKey: QK.admin.moderationDetail(item?.feature ?? "", item?.id ?? ""),
    queryFn:  () => moderationApi.detail(item!.feature, item!.id),
    enabled:  enabled && item !== null,
  });
}

export type ModerationAction = "unpublish" | "delete";

/** Unpublish or delete one piece of content, then refresh everything that counted it. */
export function useModerateContent() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ item, action, reason }: { item: ModeratedContent; action: ModerationAction; reason?: string }) =>
      action === "delete"
        ? moderationApi.remove(item.feature, item.id, reason)
        : moderationApi.unpublish(item.feature, item.id, reason),

    onSuccess: (_data, { action }) => {
      qc.invalidateQueries({ queryKey: QK.admin.moderationRoot });
      qc.invalidateQueries({ queryKey: QK.admin.stats });
      toast.success(action === "delete" ? "Content deleted." : "Content unpublished.");
    },
    onError: (_error, { action }) =>
      toast.error(action === "delete" ? "Could not delete it. Please try again." : "Could not unpublish it. Please try again."),
  });
}
