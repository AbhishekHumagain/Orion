import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog/ConfirmDialog";
import type { ContentBlock, ContentBlockRequest, ContentBlockType, LessonStep, PlaygroundLessonDetail } from "@/types";
import { ContentBlockView } from "../learn/ContentBlockView";
import { ContentBlockFormModal } from "../editors/ContentBlockFormModal";
import { AddButton, ItemToolbar } from "../editors/fields";
import { useDeleteBlock, useReorderBlock } from "../../hooks/usePlayground";

/** Short, supporting blocks go in the side rail on wide screens. */
const SIDE_TYPES: ContentBlockType[] = ["KeyPoints", "Callout"];

const toRequest = (b: ContentBlock, orderIndex = b.orderIndex): ContentBlockRequest => ({
  step: b.step, blockType: b.blockType, title: b.title ?? null, data: b.data, orderIndex,
});

interface Props {
  lesson:  PlaygroundLessonDetail;
  step:    Extract<LessonStep, "Concept" | "Visualize">;
  canEdit: boolean;
}

/** Concept and Visualize steps: a column of teaching blocks plus a side rail. */
export function BlocksStep({ lesson, step, canEdit }: Props) {
  const blocks = lesson.contentBlocks
    .filter((b) => b.step === step)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const main = blocks.filter((b) => !SIDE_TYPES.includes(b.blockType));
  const side = blocks.filter((b) => SIDE_TYPES.includes(b.blockType));

  const [editing, setEditing]   = useState<ContentBlock | null>(null);
  const [adding, setAdding]     = useState(false);
  const [deleting, setDeleting] = useState<ContentBlock | null>(null);
  const { mutate: reorder }     = useReorderBlock();
  const { mutate: remove, isPending: isDeleting } = useDeleteBlock();

  const nextOrder = blocks.reduce((max, b) => Math.max(max, b.orderIndex), 0) + 1;

  /** Swap order with the neighbour in the same column so the move is visible. */
  const move = (column: ContentBlock[], i: number, dir: -1 | 1) => {
    const a = column[i], b = column[i + dir];
    // Equal indexes can't be swapped; fall back to positions.
    const [ai, bi] = a.orderIndex === b.orderIndex ? [i + dir, i] : [b.orderIndex, a.orderIndex];
    reorder({ blockId: a.id, body: toRequest(a, ai) });
    reorder({ blockId: b.id, body: toRequest(b, bi) });
  };

  const renderColumn = (column: ContentBlock[]) =>
    column.map((block, i) => (
      <div key={block.id} className={canEdit ? "group relative" : undefined}>
        <ContentBlockView block={block} />
        {canEdit && (
          <ItemToolbar
            className="absolute top-2 right-2 bg-white/95 border border-surface-border rounded-lg shadow-sm opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
            onMoveUp={i > 0 ? () => move(column, i, -1) : undefined}
            onMoveDown={i < column.length - 1 ? () => move(column, i, 1) : undefined}
            onEdit={() => setEditing(block)}
            onDelete={() => setDeleting(block)}
          />
        )}
      </div>
    ));

  if (blocks.length === 0 && !canEdit) {
    return (
      <div className="rounded-xl border border-dashed border-surface-border bg-white p-10 text-center text-sm text-slate-400">
        Your teacher hasn't added {step === "Concept" ? "an explanation" : "diagrams or videos"} for this lesson yet.
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          {renderColumn(main)}
          {canEdit && <AddButton onClick={() => setAdding(true)}>Add block to {step}</AddButton>}
        </div>
        {side.length > 0 && <div className="space-y-4">{renderColumn(side)}</div>}
      </div>

      <ContentBlockFormModal
        open={adding || !!editing}
        onClose={() => { setAdding(false); setEditing(null); }}
        lessonId={lesson.id}
        step={step}
        block={editing}
        nextOrder={nextOrder}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove(deleting.id, { onSettled: () => setDeleting(null) })}
        title="Delete block"
        message={`Delete this ${deleting?.blockType ?? ""} block? Students will no longer see it.`}
        confirmLabel="Delete"
        loading={isDeleting}
        intent="danger"
      />
    </>
  );
}
