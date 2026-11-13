import { apiClient } from "./client";
import type { SearchResults } from "@/types";

export const searchApi = {
  /**
   * GET /api/search?q= — lessons and SDLC documents the caller can open, plus
   * users for a SuperAdmin. The server applies the role and ownership rules.
   */
  search: (q: string, signal?: AbortSignal) =>
    apiClient.get<SearchResults>("/search", { params: { q }, signal }).then((r) => r.data),
};
