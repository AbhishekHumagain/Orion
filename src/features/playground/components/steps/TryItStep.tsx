import { useEffect, useState } from "react";
import {
  ArrowPathIcon, BeakerIcon, CheckCircleIcon, LightBulbIcon, LockClosedIcon, PlayIcon, XCircleIcon,
} from "@heroicons/react/24/solid";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog/ConfirmDialog";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import type { ChallengeRunResult, PlaygroundChallenge, PlaygroundLessonDetail } from "@/types";
import { CodeEditor } from "../learn/CodeEditor";
import { Markdown } from "../learn/Markdown";
import { EMPTY_OUTPUT, OutputPanel, type RunOutput } from "../learn/OutputPanel";
import { ChallengeFormModal } from "../editors/ChallengeFormModal";
import { AddButton, ItemToolbar } from "../editors/fields";
import {
  useChallengeSolution, useDeleteChallenge, useExecuteCode, useRunChallengeTests,
} from "../../hooks/usePlayground";
import type { LessonProgressApi } from "../../hooks/useLessonProgress";

/** Failed test runs before a student may reveal the reference solution. */
const ATTEMPTS_BEFORE_SOLUTION = 3;

// Keyed by user as well as challenge: on a shared computer the next person to sign in
// must not be handed the previous person's unfinished code.
const draftKey = (id: string) =>
  `orion.playground.draft.${useAuthStore.getState().user?.id ?? "anon"}.${id}`;

function loadDraft(id: string, fallback: string) {
  try { return localStorage.getItem(draftKey(id)) ?? fallback; } catch { return fallback; }
}

function saveDraft(id: string, code: string) {
  try { localStorage.setItem(draftKey(id), code); } catch { /* storage blocked */ }
}

const difficultyStyle: Record<string, string> = {
  Easy:   "bg-green-100 text-success",
  Medium: "bg-amber-100 text-warning",
  Hard:   "bg-red-100 text-error",
};

interface Props {
  lesson:   PlaygroundLessonDetail;
  canEdit:  boolean;
  progress: LessonProgressApi;
}

/**
 * Try It step: the student's own sandbox. Code here is only stored in the student's
 * browser — it never changes the lesson. "Run tests" grades it on the server.
 */
export function TryItStep({ lesson, canEdit, progress }: Props) {
  const challenges = [...lesson.challenges].sort((a, b) => a.orderIndex - b.orderIndex);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = challenges.find((c) => c.id === activeId) ?? challenges[0];

  const [editing, setEditing]   = useState<PlaygroundChallenge | null>(null);
  const [adding, setAdding]     = useState(false);
  const [deleting, setDeleting] = useState<PlaygroundChallenge | null>(null);
  const { mutate: remove, isPending: isDeleting } = useDeleteChallenge();

  const nextOrder = challenges.reduce((m, c) => Math.max(m, c.orderIndex), 0) + 1;
  const passed    = progress.get(lesson.id).challengesPassed;

  return (
    <div className="space-y-3">
      {(challenges.length > 1 || canEdit) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {challenges.map((c, i) => (
            <div key={c.id} className="flex items-center">
              <button
                onClick={() => setActiveId(c.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors",
                  c.id === active?.id
                    ? "bg-primary-800 theme-fixed text-white border-primary-800"
                    : "bg-white text-slate-600 border-surface-border hover:bg-surface-muted",
                )}
              >
                {passed.includes(c.id) && <CheckCircleIcon className="w-3.5 h-3.5 text-green-400" />}
                Challenge {i + 1}: {c.title}
              </button>
              {canEdit && c.id === active?.id && (
                <ItemToolbar className="ml-1" onEdit={() => setEditing(c)} onDelete={() => setDeleting(c)} />
              )}
            </div>
          ))}
          {canEdit && (
            <button onClick={() => setAdding(true)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-primary-700 border border-dashed border-primary-300 hover:bg-primary-50">
              + Add challenge
            </button>
          )}
        </div>
      )}

      {active ? (
        <ChallengeWorkspace
          key={active.id}
          challenge={active}
          index={challenges.indexOf(active)}
          total={challenges.length}
          isTeacher={canEdit}
          onPassed={() => progress.recordChallengePassed(lesson.id, active.id)}
        />
      ) : (
        <FreeSandbox
          starter={lesson.codeExamples[0]?.code ?? "# Experiment with the ideas from this lesson\n"}
          storageId={`free.${lesson.id}`}
          addButton={canEdit ? <AddButton onClick={() => setAdding(true)}>Add a graded challenge</AddButton> : null}
        />
      )}

      {canEdit && (
        <>
          <ChallengeFormModal
            open={adding || !!editing}
            onClose={() => { setAdding(false); setEditing(null); }}
            lessonId={lesson.id}
            challenge={editing}
            nextOrder={nextOrder}
          />
          <ConfirmDialog
            open={!!deleting}
            onClose={() => setDeleting(null)}
            onConfirm={() => deleting && remove(deleting.id, {
              onSuccess: () => { setActiveId(null); setDeleting(null); },
              onError:   () => setDeleting(null),
            })}
            title="Delete challenge"
            message={`Delete "${deleting?.title ?? ""}"? Students will no longer see it.`}
            confirmLabel="Delete"
            loading={isDeleting}
            intent="danger"
          />
        </>
      )}
    </div>
  );
}

// ─── Challenge workspace ──────────────────────────────────────────────────────

function ChallengeWorkspace({ challenge, index, total, isTeacher, onPassed }: {
  challenge: PlaygroundChallenge;
  index:     number;
  total:     number;
  isTeacher: boolean;
  onPassed:  () => void;
}) {
  const [code, setCode]         = useState(() => loadDraft(challenge.id, challenge.starterCode));
  const [run, setRun]           = useState<{ hasRun: boolean } & RunOutput>({ hasRun: false, ...EMPTY_OUTPUT });
  const [result, setResult]     = useState<ChallengeRunResult | null>(null);
  const [failedRuns, setFailed] = useState(0);
  const [hintsShown, setHints]  = useState(0);
  const [solution, setSolution] = useState<string | null>(isTeacher ? challenge.solutionCode ?? null : null);
  const [confirmReset, setConfirmReset] = useState(false);

  const { mutate: execute, isPending: isRunning } = useExecuteCode();
  const { mutate: runTests, isPending: isTesting } = useRunChallengeTests();
  const { mutate: fetchSolution, isPending: isFetchingSolution } = useChallengeSolution();

  useEffect(() => { saveDraft(challenge.id, code); }, [challenge.id, code]);

  const handleRun = () => {
    setRun({ hasRun: true, ...EMPTY_OUTPUT });
    execute(
      { code, language: "python" },
      {
        onSuccess: (r) => setRun({ hasRun: true, output: r.output ?? "", error: r.error ?? null, exitCode: r.exitCode ?? null }),
        onError:   () => setRun({ hasRun: true, output: "", error: "Execution failed. Please try again.", exitCode: 1 }),
      },
    );
  };

  const handleTests = () =>
    runTests({ challengeId: challenge.id, code }, {
      onSuccess: (r) => {
        setResult(r);
        if (r.allPassed) onPassed(); else setFailed((n) => n + 1);
      },
    });

  const solutionUnlocked = isTeacher || failedRuns >= ATTEMPTS_BEFORE_SOLUTION || !!result?.allPassed;
  const resultFor = (name: string) => result?.results.find((r) => r.name === name);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
      {/* ── Left: task, tests, hints ── */}
      <div className="space-y-4">
        <section className="rounded-xl border border-surface-border bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1 text-[10.5px] font-black uppercase tracking-widest text-primary-700">
              <BeakerIcon className="w-3.5 h-3.5" /> Challenge {index + 1} of {total}
            </p>
            <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-bold", difficultyStyle[challenge.difficulty] ?? "bg-primary-100 text-primary-800")}>
              {challenge.difficulty}
            </span>
          </div>
          <h3 className="mt-1.5 text-base font-black text-slate-900">{challenge.title}</h3>
          <Markdown className="mt-1.5 text-[13px]">{challenge.instructions}</Markdown>
        </section>

        <section className="rounded-xl border border-surface-border bg-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-black text-slate-900">🧪 Test cases</h3>
            {result && (
              <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-bold",
                result.allPassed ? "bg-green-100 text-success" : "bg-red-100 text-error")}>
                {result.passed} / {result.total} passed
              </span>
            )}
          </div>
          <div className="mt-2 space-y-2">
            {challenge.testCases.map((t) => {
              const r = resultFor(t.name);
              return (
                <details key={t.name} className={cn(
                  "rounded-lg px-3 py-2 text-[12.5px]",
                  !r ? "bg-surface-muted" : r.passed ? "bg-green-50" : "bg-red-50",
                )} open={!!r && !r.passed}>
                  <summary className="flex items-center gap-2 cursor-pointer list-none">
                    {!r ? <span className="w-4 h-4 rounded-full border-2 border-slate-300 flex-none" />
                      : r.passed ? <CheckCircleIcon className="w-4 h-4 text-success flex-none" />
                      : <XCircleIcon className="w-4 h-4 text-error flex-none" />}
                    <span className="font-semibold text-slate-800">{t.name}</span>
                  </summary>
                  <div className="mt-2 space-y-1.5">
                    <pre className="rounded bg-white/80 px-2 py-1.5 font-mono text-[11.5px] text-slate-700 whitespace-pre-wrap">{t.code}</pre>
                    <p className="text-[11px] text-slate-500">Expected output:</p>
                    <pre className="rounded bg-white/80 px-2 py-1.5 font-mono text-[11.5px] text-success whitespace-pre-wrap">{t.expectedOutput || "(nothing)"}</pre>
                    {r && !r.passed && (
                      <>
                        <p className="text-[11px] text-slate-500">Your output:</p>
                        <pre className="rounded bg-white/80 px-2 py-1.5 font-mono text-[11.5px] text-error whitespace-pre-wrap">
                          {r.error ? r.error : (r.actualOutput || "(nothing)")}
                        </pre>
                      </>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
          {result?.allPassed && (
            <p className="mt-3 rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-[13px] font-semibold text-success">
              🎉 All tests pass — nice work!
            </p>
          )}
        </section>

        {challenge.hints.length > 0 && (
          <section className="rounded-xl border border-surface-border bg-white p-4">
            <h3 className="flex items-center gap-1.5 text-[13px] font-black text-slate-900">
              <LightBulbIcon className="w-4 h-4 text-warning" /> Hints
            </h3>
            <div className="mt-2 space-y-1.5">
              {challenge.hints.map((hint, i) =>
                i < hintsShown || isTeacher ? (
                  <div key={i} className="rounded-lg bg-primary-50 px-3 py-2 text-[12.5px]">
                    <b>Hint {i + 1}</b> — <Markdown className="inline text-[12.5px] [&>p]:inline">{hint}</Markdown>
                  </div>
                ) : i === hintsShown ? (
                  <button key={i} onClick={() => setHints((n) => n + 1)}
                          className="w-full text-left rounded-lg border border-dashed border-surface-border px-3 py-2 text-[12.5px] text-slate-500 hover:bg-surface-muted">
                    🔒 Reveal hint {i + 1}
                  </button>
                ) : null,
              )}
            </div>
          </section>
        )}

        <section className="rounded-xl border border-surface-border bg-white p-4">
          <h3 className="text-[13px] font-black text-slate-900">Reference solution</h3>
          {solution ? (
            <>
              <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-[#1e1f1c] theme-fixed px-3 py-2 font-mono text-[11.5px] leading-5 text-slate-100">{solution}</pre>
              <button onClick={() => setCode(solution)} className="mt-2 text-xs font-bold text-primary-700 hover:underline">
                Load into editor
              </button>
            </>
          ) : solutionUnlocked ? (
            <button
              onClick={() => fetchSolution(challenge.id, { onSuccess: (r) => setSolution(r.solutionCode) })}
              disabled={isFetchingSolution}
              className="mt-2 w-full rounded-lg border border-surface-border px-3 py-2 text-[12.5px] font-semibold hover:bg-surface-muted"
            >
              {isFetchingSolution ? "Loading…" : "Show solution"}
            </button>
          ) : (
            <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-slate-400">
              <LockClosedIcon className="w-3.5 h-3.5" />
              Unlocks after {ATTEMPTS_BEFORE_SOLUTION} test runs ({failedRuns}/{ATTEMPTS_BEFORE_SOLUTION})
            </p>
          )}
        </section>
      </div>

      {/* ── Right: the student's editor ── */}
      <div className="flex flex-col rounded-xl overflow-hidden border border-[#2c2e26] bg-[#1e1f1c] theme-fixed min-h-[560px]">
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 bg-[#1b2433] theme-fixed text-white">
          <span className="text-sm font-bold">My sandbox</span>
          <span className="px-2 py-0.5 rounded-full bg-[#2e4a6b] theme-fixed text-[#cfe0f2] text-[11px] font-bold">Python</span>
          <span className="text-[11px] text-slate-400">· saved in this browser</span>
          <span className="flex-1" />
          <button onClick={() => setConfirmReset(true)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-[#2a3445] theme-fixed text-[#cbd3df] border border-[#3a4557] hover:text-white">
            <ArrowPathIcon className="w-3 h-3" /> Reset
          </button>
          <button onClick={handleRun} disabled={isRunning}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-primary-600 hover:bg-primary-500 disabled:opacity-60">
            <PlayIcon className="w-3 h-3" /> {isRunning ? "Running…" : "Run"}
          </button>
          <button onClick={handleTests} disabled={isTesting}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-success hover:brightness-110 disabled:opacity-60">
            <CheckCircleIcon className="w-3.5 h-3.5" /> {isTesting ? "Testing…" : "Run tests"}
          </button>
        </div>
        <div className="h-[440px]">
          <CodeEditor value={code} onChange={setCode} />
        </div>
        <OutputPanel {...run} isRunning={isRunning} onClear={() => setRun({ hasRun: false, ...EMPTY_OUTPUT })}
                     emptyText="Press ▶ Run to try your code, or Run tests to check it." />
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => { setCode(challenge.starterCode); setResult(null); setConfirmReset(false); }}
        title="Reset code"
        message="Replace your code with the original starter code? Your changes will be lost."
        confirmLabel="Reset"
        intent="danger"
      />
    </div>
  );
}

// ─── Free sandbox (lesson without challenges) ─────────────────────────────────

function FreeSandbox({ starter, storageId, addButton }: {
  starter: string; storageId: string; addButton: React.ReactNode;
}) {
  const [code, setCode] = useState(() => loadDraft(storageId, starter));
  const [run, setRun]   = useState<{ hasRun: boolean } & RunOutput>({ hasRun: false, ...EMPTY_OUTPUT });
  const { mutate: execute, isPending } = useExecuteCode();

  useEffect(() => { saveDraft(storageId, code); }, [storageId, code]);

  const handleRun = () => {
    setRun({ hasRun: true, ...EMPTY_OUTPUT });
    execute({ code, language: "python" }, {
      onSuccess: (r) => setRun({ hasRun: true, output: r.output ?? "", error: r.error ?? null, exitCode: r.exitCode ?? null }),
      onError:   () => setRun({ hasRun: true, output: "", error: "Execution failed. Please try again.", exitCode: 1 }),
    });
  };

  return (
    <div className="space-y-3">
      {addButton}
      <div className="flex flex-col rounded-xl overflow-hidden border border-[#2c2e26] bg-[#1e1f1c] theme-fixed min-h-[520px]">
        <div className="flex items-center gap-2 px-4 py-2.5 bg-[#1b2433] theme-fixed text-white">
          <span className="text-sm font-bold">Free sandbox</span>
          <span className="text-[11px] text-slate-400">· no graded challenge for this lesson — experiment freely</span>
          <span className="flex-1" />
          <button onClick={() => setCode(starter)} className="px-2.5 py-1 rounded-md text-xs font-bold bg-[#2a3445] theme-fixed text-[#cbd3df]">Reset</button>
          <button onClick={handleRun} disabled={isPending}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-primary-600 hover:bg-primary-500 disabled:opacity-60">
            <PlayIcon className="w-3 h-3" /> Run
          </button>
        </div>
        <div className="h-[440px]"><CodeEditor value={code} onChange={setCode} /></div>
        <OutputPanel {...run} isRunning={isPending} />
      </div>
    </div>
  );
}
