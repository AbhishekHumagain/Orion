import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { FEATURES, authorLabel } from "../moderation";
import type { ModerationAction } from "../hooks/useModeration";
import type { ModeratedContent } from "@/types";

const MAX_REASON = 500;

const VERB: Record<ModerationAction, string> = {
  publish:   "Publish",
  unpublish: "Unpublish",
  delete:    "Delete",
};

const EFFECT: Record<ModerationAction, string> = {
  publish:   "Students will be able to see it, and they will be notified that it is available.",
  unpublish: "Students will no longer see it. Its author keeps it and can publish it again.",
  delete:    "It will be removed for everyone, including its author. This cannot be undone.",
};

interface Props {
  /** What is being acted on; null keeps the dialog closed. */
  target:    { item: ModeratedContent; action: ModerationAction } | null;
  loading:   boolean;
  onClose:   () => void;
  onConfirm: (reason: string) => void;
}

/** Confirms an unpublish or delete, with an optional note that is passed on to the author. */
export function ModerationActionModal({ target, loading, onClose, onConfirm }: Props) {
  const [reason, setReason] = useState("");

  // A reason typed for one item must not carry over to the next.
  useEffect(() => { setReason(""); }, [target?.item.id, target?.action]);

  // What the dialog shows outlives `target` by one fade-out, so its wording does not
  // change while it is closing.
  const [shown, setShown] = useState(target);
  useEffect(() => { if (target) setShown(target); }, [target]);

  const item     = shown?.item;
  const action   = shown?.action ?? "unpublish";
  const isDelete = action === "delete";
  const noun     = item ? FEATURES[item.feature].noun : "content";
  const author   = item ? authorLabel(item) : null;
  const notifies = !!item?.ownerId;

  return (
    <Modal
      open={target !== null}
      onClose={loading ? () => {} : onClose}
      title={`${VERB[action]} this ${noun}?`}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button
            variant={isDelete ? "danger" : "primary"}
            loading={loading}
            onClick={() => onConfirm(reason.trim())}
          >
            {VERB[action]}
          </Button>
        </>
      }
    >
      {item && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <p className="text-sm font-semibold text-slate-800 break-words">{item.title}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {author!.name}{author!.role ? ` · ${author!.role}` : ""}
            </p>
          </div>

          <p className="text-sm text-slate-600">
            {EFFECT[action]}
            {notifies ? " The author will be notified." : ""}
          </p>

          <Textarea
            label="Reason (optional)"
            placeholder={notifies ? "Shown to the author in their notification…" : "For your own reference…"}
            rows={3}
            maxLength={MAX_REASON}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            helperText={`${reason.length}/${MAX_REASON}`}
            disabled={loading}
          />
        </div>
      )}
    </Modal>
  );
}
