import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { PlaygroundCodeExample, WalkthroughStep } from "@/types";
import { useUpdateWalkthrough } from "../../hooks/usePlayground";
import { AddButton, Field, ItemToolbar, TextArea, TextInput, lines } from "./fields";

interface StepDraft {
  line:        string;
  title:       string;
  explanation: string;
  predict:     string;
  answer:      string;
  output:      string;
  /** "name = value" per line */
  variables:   string;
}

const toDraft = (s: WalkthroughStep): StepDraft => ({
  line:        String(s.line),
  title:       s.title ?? "",
  explanation: s.explanation,
  predict:     s.predict ?? "",
  answer:      s.answer ?? "",
  output:      s.output ?? "",
  variables:   (s.variables ?? []).map((v) => `${v.name} = ${v.value}`).join("\n"),
});

function toStep(d: StepDraft): WalkthroughStep {
  const step: WalkthroughStep = { line: Number(d.line), explanation: d.explanation.trim() };
  if (d.title.trim())   step.title = d.title.trim();
  if (d.predict.trim()) { step.predict = d.predict.trim(); step.answer = d.answer.trim(); }
  if (d.output)         step.output = d.output.replace(/\s+$/, "");
  const variables = lines(d.variables).map((l) => {
    const i = l.indexOf("=");
    return i < 0 ? { name: l, value: "" } : { name: l.slice(0, i).trim(), value: l.slice(i + 1).trim() };
  });
  if (variables.length) step.variables = variables;
  return step;
}

interface Props {
  open:    boolean;
  onClose: () => void;
  example: PlaygroundCodeExample;
}

/** Teacher editor for the guided, line-by-line walkthrough of a code example. */
export function WalkthroughEditorModal({ open, onClose, example }: Props) {
  const [steps, setSteps] = useState<StepDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { mutate: save, isPending } = useUpdateWalkthrough();
  const codeLines = example.code.replace(/\r\n/g, "\n").split("\n");

  useEffect(() => {
    if (open) { setSteps(example.walkthroughSteps.map(toDraft)); setError(null); }
  }, [open, example]);

  const update = (i: number, patch: Partial<StepDraft>) =>
    setSteps((s) => s.map((step, idx) => (idx === i ? { ...step, ...patch } : step)));

  const move = (i: number, dir: -1 | 1) =>
    setSteps((s) => {
      const next = [...s];
      [next[i], next[i + dir]] = [next[i + dir], next[i]];
      return next;
    });

  const handleSave = () => {
    const bad = steps.findIndex((s) => {
      const n = Number(s.line);
      return !Number.isInteger(n) || n < 1 || n > codeLines.length || !s.explanation.trim();
    });
    if (bad >= 0) {
      setError(`Step ${bad + 1}: pick a line between 1 and ${codeLines.length} and write an explanation.`);
      return;
    }
    save({ exampleId: example.id, steps: steps.map(toStep) }, { onSuccess: onClose });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="full"
      title={`Walkthrough steps — ${example.title}`}
      footer={
        <>
          {error && <span className="mr-auto text-sm text-red-500">{error}</span>}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} loading={isPending}>Save walkthrough</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6">
        {/* Code reference with line numbers */}
        <div>
          <p className="mb-2 text-[10.5px] font-black uppercase tracking-widest text-slate-400">Code (saved version)</p>
          <pre className="rounded-lg bg-[#1e1f1c] theme-fixed py-3 text-[12.5px] leading-[21px] font-mono text-slate-200 overflow-auto max-h-[60vh]">
            {codeLines.map((l, i) => (
              <div key={i} className="px-3 whitespace-pre">
                <span className="inline-block w-7 mr-3 text-right text-slate-500 select-none">{i + 1}</span>{l || " "}
              </div>
            ))}
          </pre>
          <p className="mt-2 text-xs text-slate-400">
            Steps follow the order the code <em>runs</em>, not the order it's written — a step can revisit an earlier line.
          </p>
        </div>

        {/* Steps */}
        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          {steps.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-400">No steps yet. Add the first one below.</p>
          )}
          {steps.map((s, i) => (
            <div key={i} className="rounded-xl border border-surface-border p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-primary-700">STEP {i + 1}</span>
                <ItemToolbar
                  onMoveUp={i > 0 ? () => move(i, -1) : undefined}
                  onMoveDown={i < steps.length - 1 ? () => move(i, 1) : undefined}
                  onDelete={() => setSteps((all) => all.filter((_, idx) => idx !== i))}
                />
              </div>
              <div className="grid grid-cols-[90px_1fr] gap-3">
                <Field label="Line">
                  <TextInput type="number" min={1} max={codeLines.length} value={s.line}
                             onChange={(e) => update(i, { line: e.target.value })} />
                </Field>
                <Field label="Title">
                  <TextInput value={s.title} onChange={(e) => update(i, { title: e.target.value })} placeholder="e.g. Create an object" />
                </Field>
              </div>
              {Number(s.line) >= 1 && Number(s.line) <= codeLines.length && (
                <code className="block mt-1 mb-2 px-2 py-1 rounded bg-surface-subtle text-[12px] font-mono text-primary-900 truncate">
                  {codeLines[Number(s.line) - 1].trim() || "(blank line)"}
                </code>
              )}
              <Field label="Explanation" hint="What happens on this line? Markdown supported." className="mt-2">
                <TextArea rows={3} value={s.explanation} onChange={(e) => update(i, { explanation: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-3 mt-2">
                <Field label="Predict question (optional)">
                  <TextInput value={s.predict} onChange={(e) => update(i, { predict: e.target.value })} placeholder="What will this print?" />
                </Field>
                <Field label="Answer">
                  <TextInput value={s.answer} disabled={!s.predict.trim()} onChange={(e) => update(i, { answer: e.target.value })} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-2">
                <Field label="Output so far" hint="Everything printed up to this step.">
                  <TextArea rows={3} mono value={s.output} onChange={(e) => update(i, { output: e.target.value })} />
                </Field>
                <Field label="Memory" hint='One per line: name = value'>
                  <TextArea rows={3} mono value={s.variables} onChange={(e) => update(i, { variables: e.target.value })}
                            placeholder={'dog = Dog(name="Buddy")'} />
                </Field>
              </div>
            </div>
          ))}
          <AddButton
            className={cn(steps.length === 0 && "mt-2")}
            onClick={() => setSteps((s) => [...s, {
              line: s.length ? s[s.length - 1].line : "1", title: "", explanation: "",
              predict: "", answer: "", output: s.length ? s[s.length - 1].output : "", variables: s.length ? s[s.length - 1].variables : "",
            }])}
          >
            Add step
          </AddButton>
        </div>
      </div>
    </Modal>
  );
}
