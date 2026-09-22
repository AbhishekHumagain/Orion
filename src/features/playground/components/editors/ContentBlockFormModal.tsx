import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { ContentBlock, ContentBlockDataMap, ContentBlockType, LessonStep } from "@/types";
import { ContentBlockView } from "../learn/ContentBlockView";
import { useSaveBlock } from "../../hooks/usePlayground";
import { Field, SelectInput, TextArea, TextInput, lines } from "./fields";

export const BLOCK_TYPES: { type: ContentBlockType; label: string; hint: string }[] = [
  { type: "Definition", label: "Definition",  hint: "Term + explanation" },
  { type: "RichText",   label: "Rich text",   hint: "Paragraphs, lists, code (markdown)" },
  { type: "Table",      label: "Table",       hint: "Comparison / key terms" },
  { type: "Image",      label: "Image",       hint: "Picture or illustration by URL" },
  { type: "Video",      label: "Video",       hint: "YouTube link or video file URL" },
  { type: "Diagram",    label: "UML diagram", hint: "PlantUML source, rendered live" },
  { type: "Callout",    label: "Callout",     hint: "Tip / common mistake / note" },
  { type: "KeyPoints",  label: "Key points",  hint: "Checklist of takeaways" },
];

/** Flat, string-only form state — every block type reads the fields it needs. */
interface Draft {
  blockType: ContentBlockType;
  title:     string;
  term:      string;
  text:      string;
  headers:   string;
  rows:      string;
  url:       string;
  caption:   string;
  alt:       string;
  plantUml:  string;
  variant:   "tip" | "warning" | "info";
  items:     string;
}

const EMPTY: Draft = {
  blockType: "Definition", title: "", term: "", text: "", headers: "", rows: "", url: "",
  caption: "", alt: "", plantUml: "@startuml\nclass Example {\n  +attribute\n  +method()\n}\n@enduml", variant: "tip", items: "",
};

const CELL = " | ";

function toDraft(block?: ContentBlock | null, defaultType?: ContentBlockType): Draft {
  if (!block) return { ...EMPTY, blockType: defaultType ?? EMPTY.blockType };
  const d = block.data as Partial<Record<string, unknown>>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    ...EMPTY,
    blockType: block.blockType,
    title:     block.title ?? "",
    term:      str(d.term),
    text:      str(d.text) || str(d.markdown),
    headers:   Array.isArray(d.headers) ? (d.headers as string[]).join(CELL) : "",
    rows:      Array.isArray(d.rows) ? (d.rows as string[][]).map((r) => r.join(CELL)).join("\n") : "",
    url:       str(d.url),
    caption:   str(d.caption),
    alt:       str(d.alt),
    plantUml:  str(d.plantUml) || EMPTY.plantUml,
    variant:   (str(d.variant) as Draft["variant"]) || "tip",
    items:     Array.isArray(d.items) ? (d.items as string[]).join("\n") : "",
  };
}

const splitCells = (row: string) => row.split("|").map((c) => c.trim());

function toData(d: Draft): ContentBlockDataMap[ContentBlockType] {
  switch (d.blockType) {
    case "Definition": return { term: d.term.trim(), text: d.text.trim() };
    case "RichText":   return { markdown: d.text.trim() };
    case "Table":      return { headers: splitCells(d.headers).filter(Boolean), rows: lines(d.rows).map(splitCells) };
    case "Image":      return { url: d.url.trim(), caption: d.caption.trim(), alt: d.alt.trim() };
    case "Video":      return { url: d.url.trim(), caption: d.caption.trim() };
    case "Diagram":    return { plantUml: d.plantUml.trim(), caption: d.caption.trim() };
    case "Callout":    return { variant: d.variant, text: d.text.trim() };
    case "KeyPoints":  return { items: lines(d.items) };
  }
}

/** Returns an error message when required fields are missing, else null. */
function validate(d: Draft): string | null {
  switch (d.blockType) {
    case "Definition": return !d.term.trim() || !d.text.trim() ? "Term and explanation are required." : null;
    case "RichText":
    case "Callout":    return !d.text.trim() ? "Text is required." : null;
    case "Table":      return !d.headers.trim() ? "Add at least one column header." : null;
    case "Image":
    case "Video":      return !d.url.trim() ? "A URL is required." : null;
    case "Diagram":    return !d.plantUml.trim() ? "PlantUML source is required." : null;
    case "KeyPoints":  return lines(d.items).length === 0 ? "Add at least one point." : null;
  }
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

interface Props {
  open:       boolean;
  onClose:    () => void;
  lessonId:   string;
  step:       LessonStep;
  /** Block being edited; omit to create a new one. */
  block?:     ContentBlock | null;
  /** Order index for a new block (end of the step). */
  nextOrder:  number;
}

export function ContentBlockFormModal({ open, onClose, lessonId, step, block, nextOrder }: Props) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(block));
  const [error, setError] = useState<string | null>(null);
  const { mutate: save, isPending } = useSaveBlock();

  useEffect(() => {
    if (open) { setDraft(toDraft(block, step === "Visualize" ? "Diagram" : "Definition")); setError(null); }
  }, [open, block, step]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const debounced = useDebounced(draft, 600);
  const preview = useMemo<ContentBlock | null>(() => {
    if (validate(debounced)) return null;
    return {
      id: "preview", lessonId, step, blockType: debounced.blockType,
      title: debounced.title.trim() || null, data: toData(debounced), orderIndex: 0,
    };
  }, [debounced, lessonId, step]);

  const handleSave = () => {
    const problem = validate(draft);
    if (problem) { setError(problem); return; }
    save(
      {
        lessonId,
        blockId: block?.id,
        body: {
          step,
          blockType:  draft.blockType,
          title:      draft.title.trim() || null,
          data:       toData(draft),
          orderIndex: block?.orderIndex ?? nextOrder,
        },
      },
      { onSuccess: onClose },
    );
  };

  const t = draft.blockType;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="full"
      title={`${block ? "Edit" : "Add"} block — ${step === "Concept" ? "Concept" : "Visualize"} step`}
      footer={
        <>
          {error && <span className="mr-auto text-sm text-red-500">{error}</span>}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} loading={isPending}>Save block</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Form ── */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Block type">
              <SelectInput value={t} onChange={(e) => set("blockType", e.target.value as ContentBlockType)}>
                {BLOCK_TYPES.map((b) => <option key={b.type} value={b.type}>{b.label}</option>)}
              </SelectInput>
            </Field>
            {t !== "Definition" && (
              <Field label="Heading (optional)">
                <TextInput value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Key terms" />
              </Field>
            )}
          </div>
          <p className="-mt-2 text-xs text-slate-400">{BLOCK_TYPES.find((b) => b.type === t)?.hint}</p>

          {t === "Definition" && (
            <>
              <Field label="Term"><TextInput value={draft.term} onChange={(e) => set("term", e.target.value)} placeholder="e.g. Encapsulation" /></Field>
              <Field label="Explanation" hint="Markdown: **bold**, *italic*, `code`">
                <TextArea rows={5} value={draft.text} onChange={(e) => set("text", e.target.value)} />
              </Field>
            </>
          )}

          {(t === "RichText" || t === "Callout") && (
            <>
              {t === "Callout" && (
                <Field label="Style">
                  <SelectInput value={draft.variant} onChange={(e) => set("variant", e.target.value as Draft["variant"])}>
                    <option value="tip">Tip (green)</option>
                    <option value="warning">Common mistake (amber)</option>
                    <option value="info">Note (blue)</option>
                  </SelectInput>
                </Field>
              )}
              <Field label="Text" hint="Markdown supported — use ```python fences for code blocks.">
                <TextArea rows={t === "RichText" ? 12 : 5} mono={t === "RichText"} value={draft.text} onChange={(e) => set("text", e.target.value)} />
              </Field>
            </>
          )}

          {t === "Table" && (
            <>
              <Field label="Column headers" hint='Separate columns with "|"'>
                <TextInput value={draft.headers} onChange={(e) => set("headers", e.target.value)} placeholder="Term | Meaning | Example" />
              </Field>
              <Field label="Rows" hint='One row per line, cells separated with "|"'>
                <TextArea rows={8} mono value={draft.rows} onChange={(e) => set("rows", e.target.value)}
                          placeholder={"Class | A blueprint | class Dog:\nObject | An instance | Dog(\"Buddy\")"} />
              </Field>
            </>
          )}

          {(t === "Image" || t === "Video") && (
            <>
              <Field label={t === "Image" ? "Image URL" : "Video URL"}
                     hint={t === "Video" ? "YouTube links are embedded automatically; .mp4 / .webm files play inline." : "Any public image URL (PNG, JPG, SVG, GIF)."}>
                <TextInput value={draft.url} onChange={(e) => set("url", e.target.value)} placeholder="https://…" />
              </Field>
              <Field label="Caption"><TextInput value={draft.caption} onChange={(e) => set("caption", e.target.value)} /></Field>
              {t === "Image" && (
                <Field label="Alt text" hint="Describe the image for screen readers.">
                  <TextInput value={draft.alt} onChange={(e) => set("alt", e.target.value)} />
                </Field>
              )}
            </>
          )}

          {t === "Diagram" && (
            <>
              <Field label="PlantUML source" hint="Class, object and sequence diagrams all work. Orion's colours are applied automatically.">
                <TextArea rows={14} mono value={draft.plantUml} onChange={(e) => set("plantUml", e.target.value)} />
              </Field>
              <Field label="Caption"><TextInput value={draft.caption} onChange={(e) => set("caption", e.target.value)} /></Field>
            </>
          )}

          {t === "KeyPoints" && (
            <Field label="Points" hint="One point per line. Markdown supported.">
              <TextArea rows={7} value={draft.items} onChange={(e) => set("items", e.target.value)} />
            </Field>
          )}
        </div>

        {/* ── Live preview ── */}
        <div>
          <p className="mb-2 text-[10.5px] font-black uppercase tracking-widest text-slate-400">Student preview</p>
          <div className="rounded-xl bg-surface-muted p-3 min-h-[200px]">
            {preview
              ? <ContentBlockView block={preview} />
              : <p className="py-16 text-center text-sm text-slate-400">Fill in the required fields to see a preview.</p>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
