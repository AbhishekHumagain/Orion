import { useState, useEffect, useCallback } from "react";
import Editor from "@monaco-editor/react";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import {
  useLessons,
  useLesson,
  useExecuteCode,
  useSaveExample,
  useCreateLesson,
  useCreateExample,
  useDeleteExample,
} from "../hooks/usePlayground";
import { LessonFormModal } from "./LessonFormModal";
import { ExampleFormModal } from "./ExampleFormModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog/ConfirmDialog";
import type { PlaygroundCategory, PlaygroundLesson, PlaygroundCodeExample } from "@/types";
import type { BadgeVariant } from "@/components/ui/Badge";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlaygroundLayoutProps {
  category:    PlaygroundCategory;
  title:       string;
  description: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function difficultyBadge(d = ""): BadgeVariant {
  const v = d.toLowerCase();
  if (v === "beginner" || v === "easy")       return "success";
  if (v === "intermediate" || v === "medium") return "warning";
  if (v === "advanced" || v === "hard")       return "error";
  return "default";
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// ─── Lesson Sidebar ───────────────────────────────────────────────────────────

function LessonSidebar({
  lessons, selectedId, onSelect, loading, isTeacher, onAddLesson,
}: {
  lessons:    PlaygroundLesson[];
  selectedId: string | null;
  onSelect:   (id: string) => void;
  loading:    boolean;
  isTeacher:  boolean;
  onAddLesson:() => void;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Spinner size="md" className="text-primary-500" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <ul className="flex-1 space-y-0.5 overflow-y-auto">
        {lessons.length === 0 && (
          <li className="px-3 py-4 text-sm text-slate-400">No lessons yet.</li>
        )}
        {lessons.map((lesson, i) => (
          <li key={lesson.id}>
            <button
              onClick={() => onSelect(lesson.id)}
              className={cn(
                "w-full text-left px-3 py-2.5 rounded-lg transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400",
                selectedId === lesson.id
                  ? "bg-primary-600 text-white shadow-sm"
                  : "hover:bg-slate-100 text-slate-700"
              )}
            >
              <div className="flex items-center gap-2">
                <span className={cn(
                  "flex-shrink-0 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center",
                  selectedId === lesson.id ? "bg-white/20 text-white" : "bg-slate-200 text-slate-500"
                )}>
                  {i + 1}
                </span>
                <span className="text-sm font-medium leading-snug truncate">{lesson.title}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {isTeacher && (
        <div className="pt-2 mt-2 border-t border-slate-100">
          <button
            onClick={onAddLesson}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/>
            </svg>
            Add Lesson
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Example Tabs ─────────────────────────────────────────────────────────────

function ExampleTabs({
  examples, activeIndex, onSelect, isTeacher, onAddExample, onDeleteExample,
}: {
  examples:         PlaygroundCodeExample[];
  activeIndex:      number;
  onSelect:         (i: number) => void;
  isTeacher:        boolean;
  onAddExample:     () => void;
  onDeleteExample:  (exampleId: string, title: string) => void;
}) {
  return (
    <div className="flex items-center border-b border-slate-700 bg-slate-800 px-2 pt-1 gap-1 min-h-[36px]">
      {examples.map((ex, i) => (
        <div key={ex.id} className="group relative flex items-center">
          <button
            onClick={() => onSelect(i)}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-t border-b-2 transition-colors",
              isTeacher ? "pr-5" : "",
              i === activeIndex
                ? "border-primary-400 text-primary-300 bg-slate-700"
                : "border-transparent text-slate-400 hover:text-slate-200"
            )}
          >
            {ex.title || `Example ${i + 1}`}
          </button>

          {/* Delete × — teacher only, revealed on group hover */}
          {isTeacher && (
            <button
              onClick={(e) => { e.stopPropagation(); onDeleteExample(ex.id, ex.title || `Example ${i + 1}`); }}
              title="Delete example"
              className={cn(
                "absolute right-0.5 top-1/2 -translate-y-1/2",
                "w-4 h-4 flex items-center justify-center rounded",
                "text-slate-500 hover:text-red-400 hover:bg-slate-600",
                "opacity-0 group-hover:opacity-100 transition-opacity",
                "text-[10px] leading-none font-bold"
              )}
            >
              ×
            </button>
          )}
        </div>
      ))}

      {isTeacher && (
        <button
          onClick={onAddExample}
          title="Add example"
          className="ml-1 w-5 h-5 flex items-center justify-center rounded text-slate-400 hover:text-primary-300 hover:bg-slate-700 transition-colors flex-shrink-0"
        >
          <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/>
          </svg>
        </button>
      )}
    </div>
  );
}

// ─── Output Panel ─────────────────────────────────────────────────────────────

function OutputPanel({
  output, error, exitCode, isRunning, hasRun, onClear,
}: {
  output:    string;
  error:     string | null;
  exitCode:  number | null;
  isRunning: boolean;
  hasRun:    boolean;
  onClear:   () => void;
}) {
  if (isRunning) {
    return (
      <div className="flex items-center gap-2 px-4 py-4 text-sm text-slate-400">
        <Spinner size="sm" className="text-primary-400" />
        <span>Executing…</span>
      </div>
    );
  }
  if (!hasRun) {
    return (
      <p className="px-4 py-4 text-sm text-slate-500 italic">
        Press <kbd className="px-1.5 py-0.5 text-xs bg-slate-700 text-slate-300 rounded border border-slate-600">▶ Run</kbd> to execute the code.
      </p>
    );
  }

  const success = !error && (exitCode === null || exitCode === 0);
  return (
    <div>
      <div className="flex items-center justify-between px-4 py-1.5 bg-slate-800 border-b border-slate-700 text-xs">
        <div className="flex items-center gap-3">
          <span className={cn("font-semibold", success ? "text-green-400" : "text-red-400")}>
            {success ? "● Completed" : "● Error"}
          </span>
          {exitCode !== null && <span className="text-slate-500">exit {exitCode}</span>}
        </div>
        <button onClick={onClear} className="text-slate-500 hover:text-slate-300 transition-colors">
          Clear
        </button>
      </div>
      {output && (
        <pre className="px-4 py-3 text-sm font-mono text-green-300 whitespace-pre-wrap break-words max-h-44 overflow-auto">
          {output}
        </pre>
      )}
      {error && (
        <pre className="px-4 py-3 text-sm font-mono text-red-400 whitespace-pre-wrap break-words max-h-40 overflow-auto bg-red-950/30">
          {error}
        </pre>
      )}
      {!output && !error && (
        <p className="px-4 py-3 text-sm text-slate-500 italic">No output produced.</p>
      )}
    </div>
  );
}

// ─── Main layout ──────────────────────────────────────────────────────────────

export function PlaygroundLayout({ category, title, description }: PlaygroundLayoutProps) {
  const user      = useAuthStore((s) => s.user);
  const isTeacher = user?.role === "Teacher" || user?.role === "SuperAdmin";

  const { data: lessons = [], isLoading: lessonsLoading } = useLessons(category);

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [activeExampleIdx, setActiveExampleIdx] = useState(0);
  const [code, setCode]                         = useState("");
  const [savedCode, setSavedCode]               = useState("");
  const [hasRun, setHasRun]                     = useState(false);
  const [autoRun, setAutoRun]                   = useState(false);
  const [output, setOutput] = useState({
    output: "", error: null as string | null, exitCode: null as number | null,
  });

  // Modals
  const [lessonModalOpen, setLessonModalOpen]   = useState(false);
  const [exampleModalOpen, setExampleModalOpen] = useState(false);

  const { data: lessonDetail, isLoading: lessonLoading, isError: lessonError } =
    useLesson(selectedLessonId);

  const { mutate: executeCode, isPending: isRunning } = useExecuteCode();
  const { mutate: saveExample,  isPending: isSaving  } = useSaveExample(selectedLessonId ?? "");
  const { mutate: createLesson }  = useCreateLesson(category);
  const { mutate: createExample } = useCreateExample(selectedLessonId ?? "");
  const { mutate: deleteExample, isPending: isDeleting } = useDeleteExample(selectedLessonId ?? "");

  // Confirm-delete state
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);

  const handleDeleteExample = (exampleId: string, title: string) => {
    setPendingDelete({ id: exampleId, title });
  };

  // Normalise field name: API may return "codeExamples" or "examples"
  const examples: PlaygroundCodeExample[] =
    lessonDetail?.codeExamples ?? lessonDetail?.examples ?? [];
  const activeExample = examples[activeExampleIdx];
  const editorLang    = activeExample?.language?.toLowerCase() === "csharp"
    ? "csharp"
    : activeExample?.language?.toLowerCase() ?? "python";

  // Track unsaved changes (teacher only)
  const isDirty = isTeacher && code !== savedCode;

  // Auto-select first lesson when list loads
  useEffect(() => {
    if (lessons.length > 0 && !selectedLessonId) {
      setSelectedLessonId(lessons[0].id);
    }
  }, [lessons, selectedLessonId]);

  // Load code when lesson detail arrives (lesson changed)
  useEffect(() => {
    const exs = lessonDetail?.codeExamples ?? lessonDetail?.examples ?? [];
    if (exs.length) {
      setActiveExampleIdx(0);
      const c = exs[0].code ?? "";
      setCode(c);
      setSavedCode(c);
      resetOutput();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonDetail?.id]);

  // Load code when example tab changes
  useEffect(() => {
    const exs = lessonDetail?.codeExamples ?? lessonDetail?.examples ?? [];
    const ex  = exs[activeExampleIdx];
    if (ex) {
      const c = ex.code ?? "";
      setCode(c);
      setSavedCode(c);
      resetOutput();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExampleIdx]);

  function resetOutput() {
    setHasRun(false);
    setOutput({ output: "", error: null, exitCode: null });
  }

  const runCode = useCallback((currentCode: string) => {
    if (!currentCode.trim()) return;
    setHasRun(true);
    executeCode(
      {
        code:     currentCode,
        language: (activeExample?.language ?? "python") as "python" | "java" | "javascript" | "csharp",
      },
      {
        onSuccess: (res) => setOutput({
          output:   res.output   ?? "",
          error:    res.error    ?? null,
          exitCode: res.exitCode ?? null,
        }),
        onError: () => setOutput({
          output: "", error: "Execution failed. Please check your code.", exitCode: 1,
        }),
      }
    );
  }, [executeCode, activeExample?.language]);

  // Debounced auto-run
  const debouncedCode = useDebounce(code, 2000);
  useEffect(() => {
    if (autoRun && debouncedCode) runCode(debouncedCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedCode]);

  /**
   * Teacher save — PATCH /api-bo/playground/examples/{id}/save
   * Send only { code }. The backend executes it, captures stdout,
   * and stores it as ExpectedOutput for students.
   * Returns { code, expectedOutput } — we update the output panel with the captured result.
   */
  const handleSave = () => {
    if (!activeExample?.id || !isDirty) return;
    saveExample(
      { exampleId: activeExample.id, body: { code } },
      {
        onSuccess: (res) => {
          setSavedCode(code);
          // Show the output the backend captured during save
          const captured = res.expectedOutput ?? res.output ?? "";
          if (captured) {
            setHasRun(true);
            setOutput({ output: captured, error: null, exitCode: 0 });
          }
        },
      }
    );
  };

  const handleSelectLesson = (id: string) => {
    if (id === selectedLessonId) return;
    setSelectedLessonId(id);
    setActiveExampleIdx(0);
    resetOutput();
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4" style={{ height: "calc(100vh - 112px)" }}>

      {/* Page header */}
      <div className="flex-shrink-0 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          {isTeacher ? (
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold border border-amber-200">
              <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
                <path d="M12.854.146a.5.5 0 0 0-.707 0L10.5 1.793 14.207 5.5l1.647-1.646a.5.5 0 0 0 0-.708zm.646 6.061L9.793 2.5 3.293 9H3.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.207zm-7.468 7.468A.5.5 0 0 1 6 13.5V13h-.5a.5.5 0 0 1-.5-.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.5-.5V10h-.5a.499.499 0 0 1-.175-.032l-.179.178a.5.5 0 0 0-.11.168l-2 5a.5.5 0 0 0 .65.65l5-2a.5.5 0 0 0 .168-.11z"/>
              </svg>
              Teacher Mode
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold border border-blue-100">
              <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2m3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2"/>
              </svg>
              Student Mode
            </span>
          )}
        </div>
      </div>

      {/* Main IDE */}
      <div className="flex gap-4 flex-1 min-h-0">

        {/* ── Lesson list ────────────────────────────────────────────────── */}
        <div className="w-56 flex-shrink-0 flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Lessons</p>
            <span className="text-xs text-slate-300">{lessons.length}</span>
          </div>
          <div className="flex-1 p-2 min-h-0 overflow-hidden flex flex-col">
            <LessonSidebar
              lessons={lessons}
              selectedId={selectedLessonId}
              onSelect={handleSelectLesson}
              loading={lessonsLoading}
              isTeacher={isTeacher}
              onAddLesson={() => setLessonModalOpen(true)}
            />
          </div>
        </div>

        {/* ── IDE panel ──────────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
          {lessonLoading && selectedLessonId ? (
            <div className="flex items-center justify-center flex-1">
              <Spinner size="lg" className="text-primary-400" />
            </div>
          ) : lessonError ? (
            <div className="flex items-center justify-center flex-1">
              <p className="text-sm text-red-400">Failed to load lesson.</p>
            </div>
          ) : lessonDetail ? (
            <>
              {/* Top bar */}
              <div className="flex-shrink-0 flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-800 border-b border-slate-700">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-sm font-semibold text-white truncate">
                    {lessonDetail.title}
                  </span>
                  {lessonDetail.difficulty && (
                    <Badge variant={difficultyBadge(lessonDetail.difficulty)} size="sm">
                      {lessonDetail.difficulty}
                    </Badge>
                  )}
                  <Badge variant="info" size="sm">
                    {editorLang.charAt(0).toUpperCase() + editorLang.slice(1)}
                  </Badge>
                  {isDirty && (
                    <span className="text-xs text-amber-400 font-medium flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Unsaved changes
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {!isTeacher && (
                    <span className="text-xs text-slate-500 italic">Local edits only</span>
                  )}

                  {/* Auto-run toggle */}
                  <button
                    onClick={() => setAutoRun((v) => !v)}
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors border",
                      autoRun
                        ? "bg-green-700 border-green-600 text-white"
                        : "bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600"
                    )}
                  >
                    <span className={cn("w-1.5 h-1.5 rounded-full", autoRun ? "bg-white animate-pulse" : "bg-slate-500")} />
                    {autoRun ? "Auto-run ON" : "Auto-run"}
                  </button>

                  {/* Save button — teacher only */}
                  {isTeacher && (
                    <button
                      onClick={handleSave}
                      disabled={isSaving || !isDirty}
                      title={isDirty ? "Save code — backend will auto-run and capture output" : "No unsaved changes"}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors border",
                        isDirty
                          ? "bg-amber-500 hover:bg-amber-400 border-amber-400 text-white"
                          : "bg-slate-700 border-slate-600 text-slate-400 cursor-not-allowed"
                      )}
                    >
                      {isSaving ? (
                        <><Spinner size="xs" className="text-white" /> Saving…</>
                      ) : (
                        <>
                          <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M2 1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H9.5a1 1 0 0 0-1 1v7.293l2.646-2.647a.5.5 0 0 1 .708.708l-3.5 3.5a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L7.5 9.293V2a2 2 0 0 1 2-2H14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h2.5a.5.5 0 0 1 0 1z"/>
                          </svg>
                          Save to DB
                        </>
                      )}
                    </button>
                  )}

                  {/* Run button */}
                  <button
                    onClick={() => runCode(code)}
                    disabled={isRunning}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-primary-600 hover:bg-primary-500 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                  >
                    {isRunning ? (
                      <><Spinner size="xs" className="text-white" /> Running…</>
                    ) : (
                      <>
                        <svg className="w-3 h-3" viewBox="0 0 12 12" fill="currentColor">
                          <path d="M2.5 2.5a.5.5 0 0 1 .757-.429l7 4a.5.5 0 0 1 0 .858l-7 4A.5.5 0 0 1 2.5 10.5v-8Z"/>
                        </svg>
                        Run
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Description callout */}
              {activeExample?.description && (
                <div className="flex-shrink-0 px-4 py-2 bg-slate-800/60 border-b border-slate-700 text-xs text-slate-300">
                  {activeExample.description}
                </div>
              )}

              {/* Example tabs */}
              <ExampleTabs
                examples={examples}
                activeIndex={activeExampleIdx}
                onSelect={setActiveExampleIdx}
                isTeacher={isTeacher}
                onAddExample={() => setExampleModalOpen(true)}
                onDeleteExample={handleDeleteExample}
              />

              {/* Monaco Editor */}
              <div className="flex-1 min-h-0">
                <Editor
                  height="100%"
                  language={editorLang}
                  value={code}
                  theme="vs-dark"
                  onChange={(val) => setCode(val ?? "")}
                  options={{
                    readOnly:             false,
                    minimap:              { enabled: false },
                    fontSize:             14,
                    lineHeight:           22,
                    scrollBeyondLastLine: false,
                    wordWrap:             "on",
                    padding:              { top: 16, bottom: 16 },
                    renderLineHighlight:  "line",
                    fontFamily:           "'JetBrains Mono', 'Fira Code', Menlo, monospace",
                    fontLigatures:        true,
                    cursorBlinking:       "smooth",
                    smoothScrolling:      true,
                    tabSize:              4,
                    insertSpaces:         true,
                    automaticLayout:      true,
                  }}
                />
              </div>

              {/* Output */}
              <div className="flex-shrink-0 border-t border-slate-700 bg-slate-900" style={{ maxHeight: "220px", overflowY: "auto" }}>
                <div className="flex items-center justify-between px-4 py-1.5 border-b border-slate-700 bg-slate-800/80">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Output</span>
                  {isTeacher && isDirty && (
                    <span className="text-xs text-amber-400 italic">
                      Save will auto-run &amp; capture output
                    </span>
                  )}
                </div>
                <OutputPanel
                  output={output.output}
                  error={output.error}
                  exitCode={output.exitCode}
                  isRunning={isRunning}
                  hasRun={hasRun}
                  onClear={resetOutput}
                />
              </div>

              {/* Expected output (student view) */}
              {!isTeacher && activeExample?.expectedOutput && (
                <details className="flex-shrink-0 border-t border-slate-700 bg-slate-800/40">
                  <summary className="px-4 py-1.5 text-xs text-slate-400 cursor-pointer hover:text-slate-200 select-none">
                    Expected output
                  </summary>
                  <pre className="px-4 pb-3 text-xs font-mono text-slate-400 whitespace-pre-wrap">
                    {activeExample.expectedOutput}
                  </pre>
                </details>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center flex-1">
              <p className="text-sm text-slate-500">Select a lesson to start coding.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Modals ─────────────────────────────────────────────────────────── */}
      <LessonFormModal
        open={lessonModalOpen}
        category={category}
        onClose={() => setLessonModalOpen(false)}
        onSubmit={(data) => {
          createLesson(
            { ...data, category, isPublished: true },
            { onSuccess: () => setLessonModalOpen(false) }
          );
        }}
      />

      <ExampleFormModal
        open={exampleModalOpen}
        lessonId={selectedLessonId ?? ""}
        onClose={() => setExampleModalOpen(false)}
        onSubmit={(data) => {
          createExample(data, { onSuccess: () => setExampleModalOpen(false) });
        }}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteExample(pendingDelete.id, {
            onSuccess: () => {
              // If we deleted the active tab, move to the previous one (or 0)
              setActiveExampleIdx((prev) => Math.max(0, prev - 1));
              setPendingDelete(null);
            },
            onError: () => setPendingDelete(null),
          });
        }}
        title="Delete Example"
        message={`Delete "${pendingDelete?.title ?? ""}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={isDeleting}
        intent="danger"
      />
    </div>
  );
}
