import { useState, useEffect, useRef, useCallback } from "react";
import Editor from "@monaco-editor/react";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/utils";
import { useLessons, useLesson, useExecuteCode } from "../hooks/usePlayground";
import type { BadgeVariant } from "@/components/ui/Badge";
import type { PlaygroundCategory, PlaygroundLesson, PlaygroundCodeExample } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlaygroundLayoutProps {
  category:    PlaygroundCategory;
  title:       string;
  description: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function difficultyBadge(difficulty: string): BadgeVariant {
  const d = difficulty?.toLowerCase();
  if (d === "beginner" || d === "easy")           return "success";
  if (d === "intermediate" || d === "medium")     return "warning";
  if (d === "advanced" || d === "hard")           return "error";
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
  lessons, selectedId, onSelect, loading,
}: {
  lessons: PlaygroundLesson[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Spinner size="md" className="text-primary-500" />
      </div>
    );
  }
  if (!lessons.length) {
    return <p className="text-sm text-slate-400 px-3 py-4">No lessons available.</p>;
  }
  return (
    <ul className="space-y-0.5">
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
                selectedId === lesson.id
                  ? "bg-white/20 text-white"
                  : "bg-slate-200 text-slate-500"
              )}>
                {i + 1}
              </span>
              <span className="text-sm font-medium leading-snug truncate">
                {lesson.title}
              </span>
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}

// ─── Example Tabs ─────────────────────────────────────────────────────────────

function ExampleTabs({
  examples, activeIndex, onSelect,
}: {
  examples: PlaygroundCodeExample[];
  activeIndex: number;
  onSelect: (i: number) => void;
}) {
  if (examples.length <= 1) return null;
  return (
    <div className="flex border-b border-slate-700 bg-slate-800 px-2 pt-1">
      {examples.map((ex, i) => (
        <button
          key={ex.id}
          onClick={() => onSelect(i)}
          className={cn(
            "px-3 py-1.5 text-xs font-medium rounded-t border-b-2 transition-colors",
            i === activeIndex
              ? "border-primary-400 text-primary-300 bg-slate-700"
              : "border-transparent text-slate-400 hover:text-slate-200"
          )}
        >
          {ex.title || `Example ${i + 1}`}
        </button>
      ))}
    </div>
  );
}

// ─── Output Panel ─────────────────────────────────────────────────────────────

function OutputPanel({
  stdout, stderr, exitCode, executionTimeMs, isRunning, hasRun,
}: {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  executionTimeMs: number | null;
  isRunning: boolean;
  hasRun: boolean;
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
        Press <kbd className="px-1.5 py-0.5 text-xs bg-slate-700 text-slate-300 rounded border border-slate-600">▶ Run</kbd> or enable auto-run to see output.
      </p>
    );
  }

  const success = !stderr && (exitCode === null || exitCode === 0);
  return (
    <div>
      {/* Status bar */}
      <div className="flex items-center gap-3 px-4 py-1.5 bg-slate-800 border-b border-slate-700 text-xs">
        <span className={cn("font-semibold", success ? "text-green-400" : "text-red-400")}>
          {success ? "● Completed" : "● Error"}
        </span>
        {exitCode !== null && <span className="text-slate-500">exit {exitCode}</span>}
        {executionTimeMs !== null && <span className="text-slate-500">{executionTimeMs}ms</span>}
      </div>

      {stdout && (
        <pre className="px-4 py-3 text-sm font-mono text-green-300 whitespace-pre-wrap break-words max-h-48 overflow-auto">
          {stdout}
        </pre>
      )}
      {stderr && (
        <pre className="px-4 py-3 text-sm font-mono text-red-400 whitespace-pre-wrap break-words max-h-40 overflow-auto bg-red-950/30">
          {stderr}
        </pre>
      )}
      {!stdout && !stderr && (
        <p className="px-4 py-3 text-sm text-slate-500 italic">No output produced.</p>
      )}
    </div>
  );
}

// ─── Main layout ──────────────────────────────────────────────────────────────

export function PlaygroundLayout({ category, title, description }: PlaygroundLayoutProps) {
  const { data: lessons = [], isLoading: lessonsLoading } = useLessons(category);
  const [selectedLessonId, setSelectedLessonId]   = useState<string | null>(null);
  const [activeExampleIdx, setActiveExampleIdx]   = useState(0);
  const [code, setCode]                           = useState<string>("");
  const [hasRun, setHasRun]                       = useState(false);
  const [autoRun, setAutoRun]                     = useState(false);
  const [output, setOutput] = useState({
    stdout: "", stderr: "", exitCode: null as number | null, executionTimeMs: null as number | null,
  });

  const { data: lessonDetail, isLoading: lessonLoading, isError: lessonError } =
    useLesson(selectedLessonId);
  const { mutate: executeCode, isPending: isRunning } = useExecuteCode();

  // Normalise field name: API may return "codeExamples" or "examples"
  const examples: PlaygroundCodeExample[] =
    lessonDetail?.codeExamples ?? lessonDetail?.examples ?? [];
  const activeExample = examples[activeExampleIdx];
  const editorLang = activeExample?.language?.toLowerCase() === "csharp"
    ? "csharp"
    : activeExample?.language?.toLowerCase() ?? "python";

  // Auto-select first lesson
  useEffect(() => {
    if (lessons.length > 0 && !selectedLessonId) {
      setSelectedLessonId(lessons[0].id);
    }
  }, [lessons, selectedLessonId]);

  // Load code when lesson detail arrives
  useEffect(() => {
    const exs = lessonDetail?.codeExamples ?? lessonDetail?.examples ?? [];
    if (exs.length) {
      setActiveExampleIdx(0);
      setCode(exs[0].code ?? "");
      resetOutput();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonDetail?.id]);

  // Load code when example tab changes
  useEffect(() => {
    const exs = lessonDetail?.codeExamples ?? lessonDetail?.examples ?? [];
    const ex = exs[activeExampleIdx];
    if (ex) { setCode(ex.code ?? ""); resetOutput(); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExampleIdx]);

  function resetOutput() {
    setHasRun(false);
    setOutput({ stdout: "", stderr: "", exitCode: null, executionTimeMs: null });
  }

  const runCode = useCallback((currentCode: string) => {
    if (!currentCode.trim()) return;
    setHasRun(true);
    executeCode(
      { code: currentCode, language: (activeExample?.language ?? "python") as "python" | "java" | "javascript" | "csharp" },
      {
        onSuccess: (res) => {
          setOutput({
            stdout:          res.stdout          ?? "",
            stderr:          res.stderr          ?? "",
            exitCode:        res.exitCode        ?? null,
            executionTimeMs: res.executionTimeMs ?? null,
          });
        },
        onError: () => {
          setOutput({ stdout: "", stderr: "Execution failed. Please check your code.", exitCode: 1, executionTimeMs: null });
        },
      }
    );
  }, [executeCode, activeExample?.language]);

  // Debounced auto-run
  const debouncedCode = useDebounce(code, 2000);
  const prevAutoRun = useRef(autoRun);
  useEffect(() => { prevAutoRun.current = autoRun; }, [autoRun]);
  useEffect(() => {
    if (autoRun && debouncedCode) runCode(debouncedCode);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedCode]);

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
      <div className="flex-shrink-0">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{description}</p>
      </div>

      {/* Main IDE panel */}
      <div className="flex gap-4 flex-1 min-h-0">

        {/* ── Left: Lesson list ───────────────────────────────────────────── */}
        <div className="w-56 flex-shrink-0 flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Lessons</p>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            <LessonSidebar
              lessons={lessons}
              selectedId={selectedLessonId}
              onSelect={handleSelectLesson}
              loading={lessonsLoading}
            />
          </div>
        </div>

        {/* ── Right: IDE ──────────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
          {lessonLoading && selectedLessonId ? (
            <div className="flex items-center justify-center flex-1">
              <Spinner size="lg" className="text-primary-400" />
            </div>
          ) : lessonError ? (
            <div className="flex items-center justify-center flex-1">
              <p className="text-sm text-red-400">Failed to load lesson. Please try again.</p>
            </div>
          ) : lessonDetail ? (
            <>
              {/* ── Top bar ──────────────────────────────────────────────── */}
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
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge variant="info" size="sm">
                    {editorLang.charAt(0).toUpperCase() + editorLang.slice(1)}
                  </Badge>
                  {/* Auto-run toggle */}
                  <button
                    onClick={() => setAutoRun((v) => !v)}
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors border",
                      autoRun
                        ? "bg-green-600 border-green-500 text-white"
                        : "bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600"
                    )}
                  >
                    <span className={cn("w-1.5 h-1.5 rounded-full", autoRun ? "bg-white animate-pulse" : "bg-slate-500")} />
                    {autoRun ? "Auto-run ON" : "Auto-run"}
                  </button>
                  {/* Run button */}
                  <button
                    onClick={() => runCode(code)}
                    disabled={isRunning}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors",
                      "bg-primary-600 hover:bg-primary-500 text-white disabled:opacity-60 disabled:cursor-not-allowed"
                    )}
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

              {/* ── Description callout ───────────────────────────────────── */}
              {activeExample?.description && (
                <div className="flex-shrink-0 px-4 py-2 bg-slate-800/60 border-b border-slate-700 text-xs text-slate-300">
                  {activeExample.description}
                </div>
              )}

              {/* ── Example tabs ─────────────────────────────────────────── */}
              <ExampleTabs
                examples={examples}
                activeIndex={activeExampleIdx}
                onSelect={setActiveExampleIdx}
              />

              {/* ── Monaco Editor ────────────────────────────────────────── */}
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
                    fontFamily:           "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Menlo, monospace",
                    fontLigatures:        true,
                    cursorBlinking:       "smooth",
                    smoothScrolling:      true,
                    tabSize:              4,
                    insertSpaces:         true,
                    automaticLayout:      true,
                  }}
                />
              </div>

              {/* ── Output panel ─────────────────────────────────────────── */}
              <div className="flex-shrink-0 border-t border-slate-700 bg-slate-900" style={{ maxHeight: "220px", overflowY: "auto" }}>
                <div className="flex items-center justify-between px-4 py-1.5 border-b border-slate-700 bg-slate-800/80">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Output</span>
                  {hasRun && !isRunning && (
                    <button onClick={resetOutput} className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                      Clear
                    </button>
                  )}
                </div>
                <OutputPanel
                  stdout={output.stdout}
                  stderr={output.stderr}
                  exitCode={output.exitCode}
                  executionTimeMs={output.executionTimeMs}
                  isRunning={isRunning}
                  hasRun={hasRun}
                />
              </div>

              {/* ── Expected output (collapsible hint) ───────────────────── */}
              {activeExample?.expectedOutput && (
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
    </div>
  );
}
