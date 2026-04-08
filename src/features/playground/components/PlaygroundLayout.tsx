import { useState, useEffect } from "react";
import Editor from "@monaco-editor/react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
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
  if (d === "beginner" || d === "easy")   return "success";
  if (d === "intermediate" || d === "medium") return "warning";
  if (d === "advanced" || d === "hard")   return "error";
  return "default";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function LessonSidebar({
  lessons,
  selectedId,
  onSelect,
  loading,
}: {
  lessons:    PlaygroundLesson[];
  selectedId: string | null;
  onSelect:   (id: string) => void;
  loading:    boolean;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Spinner size="md" className="text-primary-500" />
      </div>
    );
  }

  if (!lessons.length) {
    return (
      <p className="text-sm text-slate-400 px-3 py-4">No lessons available.</p>
    );
  }

  return (
    <ul className="space-y-1">
      {lessons.map((lesson) => (
        <li key={lesson.id}>
          <button
            onClick={() => onSelect(lesson.id)}
            className={cn(
              "w-full text-left px-3 py-2.5 rounded-lg transition-colors",
              "hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
              selectedId === lesson.id
                ? "bg-primary-50 border border-primary-200"
                : "border border-transparent"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className={cn(
                "text-sm font-medium leading-snug",
                selectedId === lesson.id ? "text-primary-700" : "text-slate-800"
              )}>
                {lesson.title}
              </span>
              {lesson.difficulty && (
                <Badge variant={difficultyBadge(lesson.difficulty)} size="sm" className="flex-shrink-0 mt-0.5">
                  {lesson.difficulty}
                </Badge>
              )}
            </div>
            {lesson.description && (
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{lesson.description}</p>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

function ExampleTabs({
  examples,
  activeIndex,
  onSelect,
}: {
  examples:    PlaygroundCodeExample[];
  activeIndex: number;
  onSelect:    (i: number) => void;
}) {
  if (examples.length <= 1) return null;

  return (
    <div className="flex gap-1 border-b border-slate-200 mb-0 px-1">
      {examples.map((ex, i) => (
        <button
          key={ex.id}
          onClick={() => onSelect(i)}
          className={cn(
            "px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
            i === activeIndex
              ? "border-primary-500 text-primary-700"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          )}
        >
          {ex.title || `Example ${i + 1}`}
        </button>
      ))}
    </div>
  );
}

function OutputPanel({
  stdout,
  stderr,
  exitCode,
  executionTimeMs,
  isRunning,
  hasRun,
}: {
  stdout:         string;
  stderr:         string;
  exitCode:       number | null;
  executionTimeMs: number | null;
  isRunning:      boolean;
  hasRun:         boolean;
}) {
  if (isRunning) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 text-sm text-slate-500">
        <Spinner size="sm" className="text-primary-500" />
        <span>Running…</span>
      </div>
    );
  }

  if (!hasRun) {
    return (
      <p className="px-4 py-3 text-sm text-slate-400 italic">
        Click <strong>Run Code</strong> to see output.
      </p>
    );
  }

  const hasError = !!stderr || (exitCode !== null && exitCode !== 0);

  return (
    <div className="divide-y divide-slate-100">
      {/* Meta bar */}
      <div className="flex items-center gap-3 px-4 py-2 bg-slate-50 text-xs text-slate-500">
        <span className={cn("font-medium", hasError ? "text-red-600" : "text-green-600")}>
          {hasError ? "✗ Failed" : "✓ Success"}
        </span>
        {exitCode !== null && <span>Exit code: {exitCode}</span>}
        {executionTimeMs !== null && <span>{executionTimeMs} ms</span>}
      </div>

      {/* stdout */}
      {stdout && (
        <pre className="px-4 py-3 text-sm font-mono text-slate-800 whitespace-pre-wrap break-words overflow-auto max-h-52">
          {stdout}
        </pre>
      )}

      {/* stderr */}
      {stderr && (
        <pre className="px-4 py-3 text-sm font-mono text-red-600 whitespace-pre-wrap break-words overflow-auto max-h-40 bg-red-50">
          {stderr}
        </pre>
      )}

      {!stdout && !stderr && (
        <p className="px-4 py-3 text-sm text-slate-400 italic">No output.</p>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function PlaygroundLayout({ category, title, description }: PlaygroundLayoutProps) {
  const { data: lessons = [], isLoading: lessonsLoading } = useLessons(category);

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [activeExampleIdx, setActiveExampleIdx] = useState(0);
  const [code, setCode] = useState<string>("");
  const [hasRun, setHasRun] = useState(false);
  const [output, setOutput] = useState({
    stdout: "",
    stderr: "",
    exitCode: null as number | null,
    executionTimeMs: null as number | null,
  });

  const { data: lessonDetail, isLoading: lessonLoading, isError: lessonError } = useLesson(selectedLessonId);
  const { mutate: executeCode, isPending: isRunning } = useExecuteCode();

  // Auto-select first lesson once loaded
  useEffect(() => {
    if (lessons.length > 0 && !selectedLessonId) {
      setSelectedLessonId(lessons[0].id);
    }
  }, [lessons, selectedLessonId]);

  // When lesson detail changes, load first example's code and reset state
  useEffect(() => {
    const exs = lessonDetail?.codeExamples ?? lessonDetail?.examples ?? [];
    if (exs.length) {
      setActiveExampleIdx(0);
      setCode(exs[0].code ?? "");
      setHasRun(false);
      setOutput({ stdout: "", stderr: "", exitCode: null, executionTimeMs: null });
    }
  }, [lessonDetail?.id]);

  // When example tab changes, load that example's code
  useEffect(() => {
    const exs = lessonDetail?.codeExamples ?? lessonDetail?.examples ?? [];
    const example = exs[activeExampleIdx];
    if (example) {
      setCode(example.code ?? "");
      setHasRun(false);
      setOutput({ stdout: "", stderr: "", exitCode: null, executionTimeMs: null });
    }
  }, [activeExampleIdx]);

  // Normalise: API may use either "codeExamples" or "examples"
  const examples: PlaygroundCodeExample[] =
    lessonDetail?.codeExamples ?? lessonDetail?.examples ?? [];

  const activeExample: PlaygroundCodeExample | undefined = examples[activeExampleIdx];

  const editorLanguage =
    activeExample?.language?.toLowerCase() === "csharp" ? "csharp"
    : activeExample?.language?.toLowerCase() ?? "python";

  const handleRun = () => {
    if (!code.trim()) return;
    setHasRun(true);
    executeCode(
      {
        code,
        language: (activeExample?.language ?? "python") as "python" | "java" | "javascript" | "csharp",
      },
      {
        onSuccess: (res) => {
          setOutput({
            stdout:          res.stdout ?? "",
            stderr:          res.stderr ?? "",
            exitCode:        res.exitCode ?? null,
            executionTimeMs: res.executionTimeMs ?? null,
          });
        },
        onError: () => {
          setOutput({
            stdout:         "",
            stderr:         "Execution failed. Please try again.",
            exitCode:       1,
            executionTimeMs: null,
          });
        },
      }
    );
  };

  const handleSelectLesson = (id: string) => {
    if (id === selectedLessonId) return;
    setSelectedLessonId(id);
    setActiveExampleIdx(0);
    setHasRun(false);
    setOutput({ stdout: "", stderr: "", exitCode: null, executionTimeMs: null });
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500 mt-1">{description}</p>
      </div>

      {/* Two-column layout */}
      <div className="flex gap-4 flex-1 min-h-0" style={{ minHeight: "calc(100vh - 220px)" }}>
        {/* Left: Lesson list */}
        <div className="w-64 flex-shrink-0 flex flex-col">
          <Card variant="bordered" padding="sm" className="flex-1 overflow-y-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 px-1">
              Lessons
            </p>
            <LessonSidebar
              lessons={lessons}
              selectedId={selectedLessonId}
              onSelect={handleSelectLesson}
              loading={lessonsLoading}
            />
          </Card>
        </div>

        {/* Right: Editor + Output */}
        <div className="flex-1 flex flex-col gap-3 min-w-0">
          {lessonLoading && selectedLessonId ? (
            <div className="flex items-center justify-center flex-1">
              <Spinner size="lg" className="text-primary-500" />
            </div>
          ) : lessonError ? (
            <Card variant="flat" padding="lg">
              <p className="text-sm text-red-500 text-center">Failed to load lesson. Please try again.</p>
            </Card>
          ) : lessonDetail ? (
            <>
              {/* Lesson info */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{lessonDetail.title}</h2>
                  <p className="text-sm text-slate-500 mt-0.5">{lessonDetail.description}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {lessonDetail.difficulty && (
                    <Badge variant={difficultyBadge(lessonDetail.difficulty)}>
                      {lessonDetail.difficulty}
                    </Badge>
                  )}
                  <Badge variant="info">
                    {editorLanguage.charAt(0).toUpperCase() + editorLanguage.slice(1)}
                  </Badge>
                </div>
              </div>

              {/* Example tabs + description */}
              {examples.length > 0 && (
                <>
                  {activeExample?.description && (
                    <p className="text-sm text-slate-600 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                      {activeExample.description}
                    </p>
                  )}

                  {/* Editor card */}
                  <Card variant="bordered" padding="none" className="flex flex-col overflow-hidden">
                    {/* Tabs */}
                    <ExampleTabs
                      examples={examples}
                      activeIndex={activeExampleIdx}
                      onSelect={(i) => setActiveExampleIdx(i)}
                    />

                    {/* Monaco Editor */}
                    <div className="flex-1" style={{ height: "360px" }}>
                      <Editor
                        height="100%"
                        language={editorLanguage}
                        value={code}
                        onChange={(val) => {
                          if (activeExample?.isEditable !== false) {
                            setCode(val ?? "");
                          }
                        }}
                        options={{
                          readOnly:         activeExample?.isEditable === false,
                          minimap:          { enabled: false },
                          fontSize:         14,
                          lineHeight:       22,
                          scrollBeyondLastLine: false,
                          wordWrap:         "on",
                          padding:          { top: 12, bottom: 12 },
                          theme:            "vs-light",
                          renderLineHighlight: "gutter",
                          fontFamily:       "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Menlo, monospace",
                          fontLigatures:    true,
                        }}
                      />
                    </div>

                    {/* Run bar */}
                    <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-200 bg-slate-50">
                      <div className="flex items-center gap-2">
                        {activeExample?.isEditable === false && (
                          <span className="text-xs text-slate-400 italic">Read-only example</span>
                        )}
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={isRunning}
                        onClick={handleRun}
                        leftIcon={
                          !isRunning ? (
                            <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                              <path d="M3 3.5a.5.5 0 0 1 .757-.429l9 5a.5.5 0 0 1 0 .858l-9 5A.5.5 0 0 1 3 13.5v-10Z" />
                            </svg>
                          ) : undefined
                        }
                      >
                        {isRunning ? "Running…" : "Run Code"}
                      </Button>
                    </div>
                  </Card>

                  {/* Output */}
                  <Card variant="bordered" padding="none">
                    <div className="px-4 py-2 border-b border-slate-200 flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Output</span>
                    </div>
                    <OutputPanel
                      stdout={output.stdout}
                      stderr={output.stderr}
                      exitCode={output.exitCode}
                      executionTimeMs={output.executionTimeMs}
                      isRunning={isRunning}
                      hasRun={hasRun}
                    />
                  </Card>

                  {/* Expected output (if available) */}
                  {activeExample?.expectedOutput && (
                    <Card variant="flat" padding="sm">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        Expected Output
                      </p>
                      <pre className="text-sm font-mono text-slate-700 whitespace-pre-wrap break-words">
                        {activeExample.expectedOutput}
                      </pre>
                    </Card>
                  )}
                </>
              )}

              {examples.length === 0 && (
                <Card variant="flat" padding="lg">
                  <p className="text-sm text-slate-400 text-center">No code examples for this lesson yet.</p>
                </Card>
              )}
            </>
          ) : !lessonsLoading && lessons.length === 0 ? (
            <Card variant="flat" padding="lg">
              <p className="text-sm text-slate-400 text-center">No lessons available yet.</p>
            </Card>
          ) : (
            <Card variant="flat" padding="lg">
              <p className="text-sm text-slate-400 text-center">Select a lesson to get started.</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
