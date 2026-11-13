import type { PlaygroundCategory } from "./playground.types";

export type SearchHitKind = "Lesson" | "SrsDocument" | "UmlDiagram" | "WbsDocument" | "User";

/** One result from GET /api/search. */
export interface SearchHit {
  kind:        SearchHitKind;
  id:          string;
  title:       string;
  /** Where the match was found, or the item's description. */
  detail:      string | null;
  /** The subject — lessons only. */
  category:    PlaygroundCategory | null;
  isPublished: boolean;
}

export interface SearchResults {
  /** The term as the server searched it; empty when it was too short. */
  query: string;
  hits:  SearchHit[];
}
