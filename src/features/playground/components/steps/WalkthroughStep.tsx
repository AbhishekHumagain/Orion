import { useEffect, useState } from "react";
import {
  ArrowPathIcon, ChevronLeftIcon, ChevronRightIcon, LockClosedIcon, PencilSquareIcon, PlayIcon,
} from "@heroicons/react/24/solid";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog/ConfirmDialog";
import { cn } from "@/lib/utils";
import type { PlaygroundCodeExample, PlaygroundLessonDetail } from "@/types";
import { CodeEditor } from "../learn/CodeEditor";
import { Markdown } from "../learn/Markdown";
import { EMPTY_OUTPUT, OutputPanel, type RunOutput } from "../learn/OutputPanel";
import { WalkthroughEditorModal } from "../editors/WalkthroughEditorModal";
import { ExampleFormModal } from "../ExampleFormModal";
import {
  useCreateExample, useDeleteExample, useExecuteCode, useSaveExample,
} from "../../hooks/usePlayground";

interface Props {
  lesson:  PlaygroundLessonDetail;
  canEdit: boolean;
}

/**
 * Walkthrough step: the lesson's code examples, stepped through line by line with an
 * explanation, a predict-the-output prompt, a memory view and the output so far.
 * Students can't edit the code here (that's what Try It is for); teachers can.
 */
export function WalkthroughStep({ lesson, canEdit }: Props) {
  const examples = lesson.codeExamples;
  // Default to the first example that actually has guided steps.
  const [activeId, setActiveId] = useState<string | null>(null);
  const active: PlaygroundCodeExample | undefined =
    examples.find((e) => e.id === activeId) ??
    examples.find((e) => e.walkthroughSteps.length > 0) ??
    examples[0];

  const [stepIndex, setStepIndex] = useState(0);
  const [revealed, setRevealed]   = useState(false);
  const [code, setCode]           = useState(active?.code ?? "");
  const [run, setRun]             = useState<{ hasRun: boolean } & RunOutput>({ hasRun: false, ...EMPTY_OUTPUT });

  const [stepsEditorOpen, setStepsEditorOpen] = useState(false);
  const [addExampleOpen, setAddExampleOpen]   = useState(false);
  const [pendingDelete, setPendingDelete]     = useState<PlaygroundCodeExample | null>(null);

  const { mutate: execute, isPending: isRunning } = useExecuteCode();
  const { mutate: saveCode, isPending: isSaving } = useSaveExample();
  const { mutate: createExample }                 = useCreateExample();
  const { mutate: deleteExample, isPending: isDeleting } = useDeleteExample();

  // Reset when the example (or its saved code) changes.
  useEffect(() => {
    setStepIndex(0);
    setRevealed(false);
    setCode(active?.code ?? "");
    setRun({ hasRun: false, ...EMPTY_OUTPUT });
  }, [active?.id, active?.code]);

  useEffect(() => setRevealed(false), [stepIndex]);

  if (!active) {
    return (
      <div className="rounded-xl border border-dashed border-surface-border bg-white p-10 text-center text-sm text-slate-400">
        {canEdit ? (
          <>
            <p className="mb-3">This lesson has no code examples yet.</p>
            <Button size="sm" onClick={() => setAddExampleOpen(true)}>Add code example</Button>
            <ExampleFormModal
              open={addExampleOpen}
              lessonId={lesson.id}
              onClose={() => setAddExampleOpen(false)}
              onSubmit={(data) => createExample(data, { onSuccess: () => setAddExampleOpen(false) })}
            />
          </>
        ) : "Your teacher hasn't added a code example for this lesson yet."}
      </div>
    );
  }

  const steps   = active.walkthroughSteps;
  const current = steps[stepIndex];
  const isDirty = canEdit && code !== active.code;

  const runCode = () => {
    setRun({ hasRun: true, ...EMPTY_OUTPUT });
    execute(
      { code, language: "python" },
      {
        onSuccess: (r) => setRun({ hasRun: true, output: r.output ?? "", error: r.error ?? null, exitCode: r.exitCode ?? null }),
        onError:   () => setRun({ hasRun: true, output: "", error: "Execution failed. Please try again.", exitCode: 1 }),
      },
    );
  };

  const saveToDb = () =>
    saveCode(
      { exampleId: active.id, body: { code } },
      { onSuccess: (r) => setRun({ hasRun: true, output: r.expectedOutput ?? r.output ?? "", error: null, exitCode: 0 }) },
    );

  return (
    <div className="space-y-3">
      {/* Example tabs */}
      {(examples.length > 1 || canEdit) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {examples.map((ex) => (
            <div key={ex.id} className="group relative flex items-center">
              <button
                onClick={() => setActiveId(ex.id)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors",
                  ex.id === active.id
                    ? "bg-primary-800 theme-fixed text-white border-primary-800"
                    : "bg-white text-slate-600 border-surface-border hover:bg-surface-muted",
                  canEdit && "pr-7",
                )}
              >
                {ex.title}
                <span className="ml-1.5 font-normal opacity-70">
                  {ex.walkthroughSteps.length ? `${ex.walkthroughSteps.length} steps` : "no steps"}
                </span>
              </button>
              {canEdit && (
                <button
                  onClick={() => setPendingDelete(ex)}
                  className="absolute right-1.5 text-[11px] font-bold opacity-50 hover:opacity-100 hover:text-red-400"
                  aria-label={`Delete ${ex.title}`}
                  title="Delete example"
                >×</button>
              )}
            </div>
          ))}
          {canEdit && (
            <button onClick={() => setAddExampleOpen(true)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-primary-700 border border-dashed border-primary-300 hover:bg-primary-50">
              + Add example
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-4">
        {/* ── Editor ── */}
        <div className="flex flex-col rounded-xl overflow-hidden border border-[#2c2e26] bg-[#1e1f1c] theme-fixed min-h-[520px]">
          <div className="flex items-center gap-2 px-4 py-2.5 bg-[#1b2433] theme-fixed text-white">
            <span className="text-sm font-bold truncate">{active.title}</span>
            <span className="px-2 py-0.5 rounded-full bg-[#2e4a6b] theme-fixed text-[#cfe0f2] text-[11px] font-bold">Python</span>
            {isDirty && <span className="text-xs text-amber-400">● Unsaved changes</span>}
            <span className="flex-1" />
            {!canEdit && (
              <span className="flex items-center gap-1 text-[11px] text-slate-400">
                <LockClosedIcon className="w-3 h-3" /> Read-only
              </span>
            )}
            {canEdit && (
              <button onClick={saveToDb} disabled={!isDirty || isSaving}
                      className="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500 text-white disabled:bg-slate-700 disabled:text-slate-400">
                {isSaving ? "Saving…" : "Save to DB"}
              </button>
            )}
            <button onClick={runCode} disabled={isRunning}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-primary-600 hover:bg-primary-500 disabled:opacity-60">
              <PlayIcon className="w-3 h-3" /> Run all
            </button>
          </div>

          {steps.length > 0 && (
            <div className="flex items-center gap-3 px-4 py-2 bg-[#20283a] theme-fixed text-[#b8c2d3] text-xs">
              <span>Step <b className="text-white">{stepIndex + 1}</b> of {steps.length}</span>
              <div className="flex-1 h-1.5 rounded-full bg-[#33405a] theme-fixed overflow-hidden">
                <div className="h-full bg-[#AEB784] transition-all" style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} />
              </div>
              <button onClick={() => setStepIndex(0)} className="p-1 hover:text-white" title="Restart" aria-label="Restart walkthrough">
                <ArrowPathIcon className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setStepIndex((i) => Math.max(0, i - 1))} disabled={stepIndex === 0}
                      className="flex items-center gap-0.5 px-2 py-1 rounded bg-[#2a3445] theme-fixed hover:text-white disabled:opacity-40">
                <ChevronLeftIcon className="w-3 h-3" /> Back
              </button>
              <button onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))} disabled={stepIndex === steps.length - 1}
                      className="flex items-center gap-0.5 px-2 py-1 rounded bg-primary-600 theme-fixed text-white font-bold hover:bg-primary-500 disabled:opacity-40">
                Next step <ChevronRightIcon className="w-3 h-3" />
              </button>
            </div>
          )}

          <div className="h-[420px]">
            <CodeEditor
              value={canEdit ? code : active.code}
              readOnly={!canEdit}
              onChange={setCode}
              highlightLine={current?.line ?? null}
            />
          </div>

          <OutputPanel
            {...(run.hasRun ? run : { output: current?.output ?? "", error: null, exitCode: null })}
            hasRun={run.hasRun || !!current?.output}
            isRunning={isRunning}
            title={run.hasRun ? "Output — full run" : "Output so far"}
            showStatus={run.hasRun}
            emptyText={steps.length ? "Nothing printed yet at this step." : undefined}
            onClear={run.hasRun ? () => setRun({ hasRun: false, ...EMPTY_OUTPUT }) : undefined}
          />
        </div>

        {/* ── Explanation / memory ── */}
        <div className="space-y-4">
          {canEdit && (
            <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
              <span className="text-xs text-amber-800">
                {steps.length ? `${steps.length} guided steps` : "No guided steps yet"} — students see this example read-only.
              </span>
              <Button size="xs" variant="outline" leftIcon={<PencilSquareIcon className="w-3.5 h-3.5" />} onClick={() => setStepsEditorOpen(true)}>
                Edit steps
              </Button>
            </div>
          )}

          {current ? (
            <>
              <section className="rounded-xl border border-surface-border border-l-4 border-l-primary-700 bg-gradient-to-r from-primary-50 to-white p-4">
                <p className="text-[10.5px] font-black uppercase tracking-widest text-primary-700">
                  Step {stepIndex + 1} · line {current.line}
                </p>
                {current.title && <h3 className="mt-1 text-base font-black text-slate-900">{current.title}</h3>}
                <Markdown className="mt-1.5 text-[14px]">{current.explanation}</Markdown>

                {current.predict && (
                  <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-[13px]">
                    <p><b>🤔 Predict:</b> {current.predict}</p>
                    {revealed ? (
                      <Markdown className="mt-2 font-semibold text-[13px] text-slate-900">{current.answer ?? ""}</Markdown>
                    ) : (
                      <button onClick={() => setRevealed(true)}
                              className="mt-2 px-2.5 py-1 rounded-md bg-white border border-blue-200 text-xs font-bold text-info hover:bg-blue-100">
                        Reveal answer
                      </button>
                    )}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-surface-border bg-white p-4">
                <h3 className="text-[13px] font-black text-slate-900">🧠 Memory at this step</h3>
                {current.variables?.length ? (
                  <table className="mt-2 w-full text-[13px]">
                    <thead>
                      <tr>
                        <th className="bg-surface-subtle px-3 py-1.5 text-left text-[11px] uppercase tracking-wide text-slate-600 rounded-tl-lg">Name</th>
                        <th className="bg-surface-subtle px-3 py-1.5 text-left text-[11px] uppercase tracking-wide text-slate-600 rounded-tr-lg">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {current.variables.map((v, i) => (
                        <tr key={i}>
                          <td className="px-3 py-1.5 border-b border-surface-subtle font-mono text-[12px] text-primary-900">{v.name}</td>
                          <td className="px-3 py-1.5 border-b border-surface-subtle font-mono text-[12px] text-slate-700">{v.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">No variables to show yet.</p>
                )}
              </section>
            </>
          ) : (
            <section className="rounded-xl border border-surface-border bg-white p-4">
              <h3 className="text-[15px] font-black text-slate-900">{active.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{active.description}</p>
              <p className="mt-3 text-xs text-slate-400">
                {canEdit
                  ? "Add guided steps so students can walk through this code one line at a time."
                  : "Press Run all to see what this program prints."}
              </p>
            </section>
          )}
          {!canEdit && (
            <p className="text-xs text-slate-400">
              Want to change the code? Head to <b>Try It</b> — this guided example stays read-only so it always works.
            </p>
          )}
        </div>
      </div>

      {canEdit && (
        <>
          <WalkthroughEditorModal open={stepsEditorOpen} onClose={() => setStepsEditorOpen(false)} example={active} />
          <ExampleFormModal
            open={addExampleOpen}
            lessonId={lesson.id}
            onClose={() => setAddExampleOpen(false)}
            onSubmit={(data) => createExample(data, { onSuccess: () => setAddExampleOpen(false) })}
          />
          <ConfirmDialog
            open={!!pendingDelete}
            onClose={() => setPendingDelete(null)}
            onConfirm={() => pendingDelete && deleteExample(pendingDelete.id, {
              onSuccess: () => { setActiveId(null); setPendingDelete(null); },
              onError:   () => setPendingDelete(null),
            })}
            title="Delete example"
            message={`Delete "${pendingDelete?.title ?? ""}" and its walkthrough? This cannot be undone.`}
            confirmLabel="Delete"
            loading={isDeleting}
            intent="danger"
          />
        </>
      )}
    </div>
  );
}
