// ─── Content moderation (SuperAdmin) ──────────────────────────────────────────
// /api-bo/moderation/content — content from every feature in one list.

export type ModerationFeature = "Playground" | "Uml" | "Srs" | "Wbs";

/** One piece of content in the moderation list. */
export interface ModeratedContent {
  id:          string;
  feature:     ModerationFeature;
  title:       string;
  /** Short description, when the author wrote one. */
  detail:      string | null;
  /** Null for content that predates authorship tracking, such as seeded lessons. */
  ownerId:     string | null;
  ownerName:   string | null;
  ownerRole:   "Student" | "Teacher" | "SuperAdmin" | null;
  isPublished: boolean;
  /** False for a student's document: students' work is never shown to other students. */
  canPublish:  boolean;
  createdAt:   string;
  updatedAt:   string;
}

/** GET /api-bo/moderation/content */
export interface ModerationPage {
  items: ModeratedContent[];
  total: number;
  page:  number;
  size:  number;
  /** Matches per feature under the current search, status and author filters. */
  counts: Record<ModerationFeature, number>;
}

export interface ModerationListParams {
  feature?:     ModerationFeature;
  search?:      string;
  isPublished?: boolean;
  authorRole?:  "Student" | "Teacher" | "SuperAdmin";
  page?:        number;
  size?:        number;
}

/** One block of a plain-text preview. */
export interface ModerationPreviewSection {
  heading: string;
  text:    string;
  /** Nesting depth, for outlines such as a WBS tree. */
  level:   number;
  /** Source code: shown in a monospaced block with its whitespace kept. */
  isCode:  boolean;
}

/** GET /api-bo/moderation/content/{feature}/{id} */
export interface ModerationContentDetail {
  item:     ModeratedContent;
  sections: ModerationPreviewSection[];
}
