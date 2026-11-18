import { useMemo } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { searchApi } from "@/api";
import { useAuthStore } from "@/store";
import { ROUTES } from "@/lib/constants";
import { useDebounce } from "@/hooks/useDebounce";
import { categoryLabel, lessonPath } from "@/features/playground/categories";
import { searchPages } from "../pages";
import { useFeatures } from "@/hooks/useFeatures";
import type { SearchHit, SearchHitKind } from "@/types";

/** The server ignores shorter terms; so do we, to keep the two in step. */
export const MIN_SEARCH_LENGTH = 2;

export type SearchGroup = "Pages" | "Lessons" | "SRS documents" | "UML diagrams" | "WBS plans" | "Users";

/** One row in the results list, wherever it came from. */
export interface SearchItem {
  key:     string;
  group:   SearchGroup;
  kind:    "Page" | SearchHitKind;
  title:   string;
  detail:  string | null;
  to:      string;
  isDraft: boolean;
}

const GROUP_OF: Record<SearchHitKind, SearchGroup> = {
  Lesson:      "Lessons",
  SrsDocument: "SRS documents",
  UmlDiagram:  "UML diagrams",
  WbsDocument: "WBS plans",
  User:        "Users",
};

/** Where a hit opens. Documents open in their tool; a user opens the filtered user list. */
function pathFor(hit: SearchHit): string {
  switch (hit.kind) {
    case "Lesson":      return hit.category ? lessonPath(hit.category, hit.id) : ROUTES.PLAYGROUND;
    case "SrsDocument": return `${ROUTES.SRS}?doc=${hit.id}`;
    case "UmlDiagram":  return `${ROUTES.UML}?doc=${hit.id}`;
    case "WbsDocument": return `${ROUTES.WBS}?doc=${hit.id}`;
    case "User":        return `${ROUTES.ADMIN_USERS}?q=${encodeURIComponent(hit.title)}`;
  }
}

function toItem(hit: SearchHit): SearchItem {
  const subject = hit.kind === "Lesson" && hit.category ? categoryLabel(hit.category) : null;
  return {
    key:     `${hit.kind}-${hit.id}`,
    group:   GROUP_OF[hit.kind],
    kind:    hit.kind,
    title:   hit.title,
    detail:  [subject, hit.detail].filter(Boolean).join(" · ") || null,
    to:      pathFor(hit),
    isDraft: !hit.isPublished,
  };
}

/**
 * Results for a search term: matching pages (found in the browser, instantly)
 * followed by content from the API (debounced). `items` is in display order, so
 * an index into it is the keyboard position.
 */
export function useGlobalSearch(term: string) {
  const role      = useAuthStore((s) => s.user?.role);
  const { isEnabled } = useFeatures();
  const trimmed   = term.trim();
  const debounced = useDebounce(trimmed, 250);
  const active    = trimmed.length >= MIN_SEARCH_LENGTH;
  const canFetch  = active && debounced.length >= MIN_SEARCH_LENGTH;

  const query = useQuery({
    queryKey:  ["search", debounced.toLowerCase()],
    queryFn:   ({ signal }) => searchApi.search(debounced, signal),
    enabled:   canFetch,
    staleTime: 30 * 1000,
    // Keep the last results on screen while the next term loads, so the list doesn't blink.
    placeholderData: keepPreviousData,
  });

  const items = useMemo<SearchItem[]>(() => {
    if (!active) return [];
    const pages = searchPages(trimmed, role, isEnabled).map((p): SearchItem => ({
      key: `page-${p.path}`, group: "Pages", kind: "Page",
      title: p.label, detail: p.detail, to: p.path, isDraft: false,
    }));
    const hits = canFetch ? (query.data?.hits ?? []).map(toItem) : [];
    return [...pages, ...hits];
  }, [active, canFetch, trimmed, role, isEnabled, query.data]);

  return {
    items,
    /** The term is long enough to search. */
    active,
    /** Waiting on the API: the typing pause, or a request in flight. */
    isSearching: active && (debounced !== trimmed || query.isFetching),
    isError:     active && query.isError,
  };
}
