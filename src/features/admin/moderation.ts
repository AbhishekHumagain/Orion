import type { BadgeVariant } from "@/components/ui/Badge";
import type { ModeratedContent, ModerationFeature } from "@/types";

/** How each feature is named and coloured in the moderation screens. */
export const FEATURES: Record<ModerationFeature, { label: string; noun: string; badge: BadgeVariant }> = {
  Playground: { label: "Lessons",       noun: "lesson",       badge: "primary" },
  Uml:        { label: "UML diagrams",  noun: "UML diagram",  badge: "info" },
  Srs:        { label: "SRS documents", noun: "SRS document", badge: "secondary" },
  Wbs:        { label: "WBS documents", noun: "WBS document", badge: "warning" },
};

export const FEATURE_ORDER: ModerationFeature[] = ["Playground", "Uml", "Srs", "Wbs"];

/** "Ada Lovelace · Teacher", or a stand-in for content with no recorded author. */
export function authorLabel(item: ModeratedContent): { name: string; role: string | null } {
  if (item.ownerName) return { name: item.ownerName, role: item.ownerRole };
  // Seeded lessons were never created by a signed-in user.
  if (!item.ownerId)  return { name: "Built-in content", role: null };
  return { name: "Unknown user", role: item.ownerRole };
}

/** Why Publish is unavailable for an item, or null when it can be published. */
export function publishBlocked(item: ModeratedContent): string | null {
  return item.canPublish ? null : "A student's work can't be published to other students";
}

/**
 * The API sends UTC timestamps without a zone suffix; without one the browser would
 * read them as local time.
 */
export function moderationDate(iso: string): string {
  const date = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
