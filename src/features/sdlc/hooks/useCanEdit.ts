import { useAuthStore } from "@/store";

/**
 * Whether the signed-in user may change this document.
 *
 * Only the author can: the API rejects every other user's edits, deletes and
 * publish toggles. Anyone else who can open it — a student looking at something
 * a teacher published — gets a view-only editor rather than controls that fail.
 *
 * False while there is no document yet, so nothing flashes up during loading.
 */
export function useCanEdit(doc: { ownerId?: string } | null | undefined): boolean {
  const userId = useAuthStore((s) => s.user?.id);
  if (!doc) return false;
  // An API that sends no owner cannot be reasoned about here; it still enforces the rule.
  if (!doc.ownerId || !userId) return true;
  return doc.ownerId.toLowerCase() === userId.toLowerCase();
}
