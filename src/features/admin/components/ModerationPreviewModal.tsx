import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { useModerationPreview, type ModerationAction } from "../hooks/useModeration";
import { FEATURES, authorLabel, moderationDate, publishBlocked } from "../moderation";
import type { ModeratedContent } from "@/types";

interface Props {
  /** The item to preview; null keeps the dialog closed. */
  item:     ModeratedContent | null;
  onClose:  () => void;
  onAction: (item: ModeratedContent, action: ModerationAction) => void;
}

/**
 * Shows what a piece of content contains, as plain text.
 *
 * Plain text on purpose: this is the one screen whose whole job is to display content
 * that may be unwelcome, so nothing the author wrote is rendered as markup.
 */
export function ModerationPreviewModal({ item, onClose, onAction }: Props) {
  // What the dialog shows outlives `item` by one fade-out, so it does not empty while closing.
  const [shown, setShown] = useState(item);
  useEffect(() => { if (item) setShown(item); }, [item]);

  const { data, isLoading, isError } = useModerationPreview(item ?? shown, item !== null);

  // The list row can be stale (someone else may have just unpublished it).
  const current  = data?.item ?? item ?? shown;
  const sections = data?.sections ?? [];
  const author   = current ? authorLabel(current) : null;

  return (
    <Modal
      open={item !== null}
      onClose={onClose}
      title={current?.title}
      size="full"
      footer={
        current && (
          <>
            <Button variant="ghost" onClick={onClose}>Close</Button>
            {current.isPublished ? (
              <Button variant="outline" onClick={() => onAction(current, "unpublish")}>Unpublish</Button>
            ) : (
              <Button
                variant="outline"
                disabled={!current.canPublish}
                title={publishBlocked(current) ?? undefined}
                onClick={() => onAction(current, "publish")}
              >
                Publish
              </Button>
            )}
            <Button variant="danger" onClick={() => onAction(current, "delete")}>Delete</Button>
          </>
        )
      }
    >
      {current && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Badge variant={FEATURES[current.feature].badge} size="sm">{FEATURES[current.feature].noun}</Badge>
            <Badge variant={current.isPublished ? "success" : "default"} size="sm" dot>
              {current.isPublished ? "Published" : "Unpublished"}
            </Badge>
            <span>{author!.name}{author!.role ? ` · ${author!.role}` : ""}</span>
            <span aria-hidden="true">·</span>
            <span>Updated {moderationDate(current.updatedAt)}</span>
          </div>

          {current.detail && <p className="text-sm text-slate-600">{current.detail}</p>}

          <div className="max-h-[55vh] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
            {isLoading ? (
              <div className="flex justify-center py-10"><Spinner size="md" className="text-primary-500" /></div>
            ) : isError ? (
              <p className="text-sm text-slate-500 text-center py-8">
                This content could not be loaded. It may have been deleted.
              </p>
            ) : sections.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">There is nothing in it yet.</p>
            ) : (
              sections.map((section, index) => (
                <div key={index} style={{ marginLeft: Math.min(section.level, 6) * 20 }}>
                  <p className="text-sm font-semibold text-slate-800 break-words">{section.heading}</p>
                  {section.text && (
                    section.isCode ? (
                      <pre className="mt-1.5 overflow-x-auto rounded-lg bg-slate-900 theme-fixed p-3 text-xs leading-relaxed text-slate-100">
                        {section.text}
                      </pre>
                    ) : (
                      <p className="mt-1 text-sm text-slate-600 whitespace-pre-wrap break-words">{section.text}</p>
                    )
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
