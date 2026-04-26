import { useQuery } from "@tanstack/react-query";
import { contentApi } from "@/api";
import { QK } from "@/lib/constants";
import type { Content } from "@/types";

// ─── Response normaliser ──────────────────────────────────────────────────────

function normaliseContent(raw: unknown): Content[] {
  if (!raw || typeof raw !== "object") return [];
  const r = raw as Record<string, unknown>;
  if (r.data && typeof r.data === "object") {
    const inner = r.data as Record<string, unknown>;
    if (Array.isArray(inner.items)) return inner.items as Content[];
  }
  if (Array.isArray(r)) return r as Content[];
  return [];
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/** Published content items available in the system */
export function useDashboardContent() {
  return useQuery({
    queryKey:  QK.content.all(),
    queryFn:   () => contentApi.getAll({ pageSize: 100 }),
    select:    normaliseContent,
    staleTime: 5 * 60 * 1000,
  });
}
