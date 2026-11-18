import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon, EyeIcon, EyeSlashIcon,
  PencilSquareIcon, PlusIcon, TrashIcon,
} from "@heroicons/react/24/outline";
import { Spinner } from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog/ConfirmDialog";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import { LESSON_STEPS, type LessonStep, type PlaygroundCategory } from "@/types";
import {
  useCreateLesson, useDeleteLesson, useLesson, useLessons, usePublishLesson, useUpdateLesson,
} from "../hooks/usePlayground";
import { useLessonProgress } from "../hooks/useLessonProgress";
import { LessonFormModal } from "./LessonFormModal";
import { categoryLabel } from "../categories";
import { BlocksStep } from "./steps/BlocksStep";
import { WalkthroughStep } from "./steps/WalkthroughStep";
import { TryItStep } from "./steps/TryItStep";
import { QuizStep } from "./steps/QuizStep";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlaygroundLayoutProps {
  category:    PlaygroundCategory;
  title:       string;
  description: string;
}

const difficultyStyle = (d: string) =>
  d === "Advanced" ? "bg-red-100 text-error"
  : d === "Intermediate" ? "bg-amber-100 text-warning"
  : "bg-green-100 text-success";

const isStep = (s: string | null): s is LessonStep => LESSON_STEPS.some((x) => x.key === s);

// ─── Stepper ──────────────────────────────────────────────────────────────────

function Stepper({ steps, current, visited, onSelect }: {
  steps:   typeof LESSON_STEPS;
  current: LessonStep; visited: LessonStep[]; onSelect: (s: LessonStep) => void;
}) {
  return (
    <nav className="grid gap-1 rounded-xl border border-surface-border bg-white p-1"
         style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
         aria-label="Lesson steps">
      {steps.map((s, i) => {
        const active = s.key === current;
        const seen   = visited.includes(s.key) && !active;
        return (
          <button
            key={s.key}
            onClick={() => onSelect(s.key)}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors min-w-0",
              active ? "bg-primary-800 theme-fixed text-white" : "text-slate-600 hover:bg-surface-muted",
            )}
          >
            <span className={cn(
              "flex-none w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold border-[1.5px]",
              active ? "border-white/50" : seen ? "bg-success border-success text-white" : "border-surface-border",
            )}>
              {seen ? <CheckIcon className="w-3.5 h-3.5" strokeWidth={3} /> : i + 1}
            </span>
            <span className="min-w-0 hidden sm:block">
              <span className="block text-[12.5px] font-bold truncate">{s.label}</span>
              <span className="block text-[10.5px] opacity-70 truncate">{s.hint}</span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}

// ─── Main layout ──────────────────────────────────────────────────────────────

export function PlaygroundLayout({ category, title, description }: PlaygroundLayoutProps) {
  const user      = useAuthStore((s) => s.user);
  const isTeacher = user?.role === "Teacher" || user?.role === "SuperAdmin";
  const [previewAsStudent, setPreviewAsStudent] = useState(false);
  const canEdit = isTeacher && !previewAsStudent;

  const [params, setParams] = useSearchParams();
  const selectedLessonId = params.get("lesson");
  const stepParam        = params.get("step");
  const step: LessonStep = isStep(stepParam) ? stepParam : "Concept";

  const progress = useLessonProgress(category);
  const { data: lessons = [], isLoading: lessonsLoading } = useLessons(category, isTeacher);
  const { data: lesson, isLoading: lessonLoading, isError: lessonError } = useLesson(selectedLessonId, isTeacher);

  const [lessonModal, setLessonModal]     = useState<"create" | "edit" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { mutate: createLesson, isPending: isCreating } = useCreateLesson();
  const { mutate: updateLesson, isPending: isUpdating } = useUpdateLesson();
  const { mutate: deleteLesson, isPending: isDeleting } = useDeleteLesson();
  const { mutate: publishLesson, isPending: isPublishing } = usePublishLesson();

  const navigate = (lessonId: string | null, nextStep: LessonStep = "Concept") => {
    const next = new URLSearchParams(params);
    if (lessonId) next.set("lesson", lessonId); else next.delete("lesson");
    next.set("step", nextStep);
    setParams(next, { replace: true });
  };

  // Auto-select the first lesson (or recover from a deleted / unknown one).
  useEffect(() => {
    if (lessonsLoading || lessons.length === 0) return;
    if (!selectedLessonId || !lessons.some((l) => l.id === selectedLessonId)) {
      navigate(lessons[0].id, step);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessons, lessonsLoading, selectedLessonId]);

  const { markVisited } = progress;
  useEffect(() => {
    if (selectedLessonId && !isTeacher) markVisited(selectedLessonId, step);
  }, [selectedLessonId, step, isTeacher, markVisited]);

  /**
   * Conceptual lessons have no code, so Walkthrough and Try It would be empty.
   * Students only see steps with content; teachers always see all five so they
   * can add it. Concept and Quiz always show — a lesson without them reads as
   * unfinished rather than deliberately short.
   */
  const visibleSteps = LESSON_STEPS.filter((s) => {
    if (canEdit || !lesson) return true;
    switch (s.key) {
      case "Visualize":   return lesson.contentBlocks.some((b) => b.step === "Visualize");
      case "Walkthrough": return lesson.codeExamples.length > 0;
      case "TryIt":       return lesson.challenges.length > 0;
      default:            return true;
    }
  });

  const lessonsDone = lessons.filter((l) => progress.isComplete(l.id)).length;
  const lessonIndex = lessons.findIndex((l) => l.id === selectedLessonId);
  // A hidden step reached by URL (e.g. ?step=TryIt on a lesson with no
  // challenges) falls back to the first step this lesson does have.
  const stepIsVisible = visibleSteps.some((s) => s.key === step);
  useEffect(() => {
    if (lesson && !stepIsVisible && visibleSteps.length > 0) {
      navigate(lesson.id, visibleSteps[0].key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id, stepIsVisible]);

  const stepIndex   = visibleSteps.findIndex((s) => s.key === step);
  const prevStep    = visibleSteps[stepIndex - 1];
  const nextStep    = visibleSteps[stepIndex + 1];
  const nextLesson  = lessons[lessonIndex + 1];
  const nextOrder   = lessons.reduce((m, l) => Math.max(m, l.orderIndex), 0) + 1;

  return (
    <div className="space-y-4">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{description}</p>
          {lessons.length > 0 && (
            <div className="flex items-center gap-2.5 mt-2">
              <div className="w-32 h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                <div className="h-full bg-primary-600 transition-all"
                     style={{ width: `${(lessonsDone / lessons.length) * 100}%` }} />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                {lessonsDone} / {lessons.length} done
              </span>
              {canEdit && (
                <button onClick={() => setLessonModal("create")}
                        className="flex items-center gap-1 text-xs font-bold text-primary-700 hover:underline">
                  <PlusIcon className="w-3.5 h-3.5" /> Add lesson
                </button>
              )}
            </div>
          )}
        </div>
        {isTeacher ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPreviewAsStudent((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-surface-border bg-white text-xs font-semibold text-slate-600 hover:bg-surface-muted"
            >
              {previewAsStudent ? <EyeSlashIcon className="w-3.5 h-3.5" /> : <EyeIcon className="w-3.5 h-3.5" />}
              {previewAsStudent ? "Exit student preview" : "Preview as student"}
            </button>
            <span className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border",
              canEdit ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-blue-50 text-blue-600 border-blue-100",
            )}>
              <PencilSquareIcon className="w-3.5 h-3.5" /> {canEdit ? "Teacher Mode" : "Student view"}
            </span>
          </div>
        ) : (
          <span className="px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold border border-blue-100">
            Student Mode
          </span>
        )}
      </div>

      <div>
        <main className="min-w-0 space-y-4 w-full">
          {lessonLoading && selectedLessonId ? (
            <div className="flex justify-center py-24"><Spinner size="lg" className="text-primary-500" /></div>
          ) : lessonError ? (
            <p className="py-24 text-center text-sm text-red-500">Failed to load lesson.</p>
          ) : !lesson ? (
            <p className="py-24 text-center text-sm text-slate-400">
              {lessonsLoading ? "" : lessons.length ? "Pick a lesson from the menu to start." : canEdit ? "Add the first lesson to get started." : "No lessons have been published yet."}
            </p>
          ) : (
            <>
              {/* Lesson header */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-black uppercase tracking-widest text-primary-700">
                    {categoryLabel(category)} · Lesson {lessonIndex + 1} of {lessons.length}
                  </p>
                  <h2 className="mt-1 text-xl font-black text-slate-900">{lesson.title}</h2>
                  <p className="text-sm text-slate-500">{lesson.description}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("px-2.5 py-1 rounded-full text-[11px] font-bold", difficultyStyle(lesson.difficulty))}>
                    ● {lesson.difficulty}
                  </span>
                  <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-100 text-primary-800 text-[11px] font-bold">
                    <ClockIcon className="w-3.5 h-3.5" /> {lesson.estimatedMinutes} min
                  </span>
                  {canEdit && (
                    <>
                      <button
                        onClick={() => publishLesson({ id: lesson.id, isPublished: !lesson.isPublished })}
                        disabled={isPublishing}
                        className={cn(
                          "px-2.5 py-1 rounded-full text-[11px] font-bold border",
                          lesson.isPublished ? "bg-green-50 text-success border-green-200" : "bg-amber-50 text-amber-700 border-amber-200",
                        )}
                        title={lesson.isPublished ? "Visible to students — click to hide" : "Hidden from students — click to publish"}
                      >
                        {lesson.isPublished ? "Published" : "Draft — publish"}
                      </button>
                      <button onClick={() => setLessonModal("edit")} title="Edit lesson" aria-label="Edit lesson"
                              className="p-1.5 rounded-md text-slate-500 hover:bg-white hover:text-slate-900">
                        <PencilSquareIcon className="w-4 h-4" />
                      </button>
                      <button onClick={() => setConfirmDelete(true)} title="Delete lesson" aria-label="Delete lesson"
                              className="p-1.5 rounded-md text-slate-500 hover:bg-white hover:text-red-500">
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <Stepper
                steps={visibleSteps}
                current={step}
                visited={isTeacher ? [] : progress.get(lesson.id).visited}
                onSelect={(s) => navigate(lesson.id, s)}
              />

              {(step === "Concept" || step === "Visualize") && <BlocksStep lesson={lesson} step={step} canEdit={canEdit} />}
              {step === "Walkthrough" && <WalkthroughStep lesson={lesson} canEdit={canEdit} />}
              {step === "TryIt"       && <TryItStep lesson={lesson} canEdit={canEdit} progress={progress} />}
              {step === "Quiz"        && <QuizStep lesson={lesson} canEdit={canEdit} progress={progress} />}

              {/* Step navigation */}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-surface-border">
                {prevStep ? (
                  <button onClick={() => navigate(lesson.id, prevStep.key)}
                          className="flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-900">
                    <ChevronLeftIcon className="w-4 h-4" /> {prevStep.label}
                  </button>
                ) : <span />}
                {nextStep ? (
                  <button onClick={() => navigate(lesson.id, nextStep.key)}
                          className="flex items-center gap-1 px-4 py-2 rounded-lg bg-primary-800 theme-fixed text-white text-sm font-bold hover:bg-primary-900">
                    Continue to {nextStep.label} <ChevronRightIcon className="w-4 h-4" />
                  </button>
                ) : nextLesson ? (
                  <button onClick={() => navigate(nextLesson.id)}
                          className="flex items-center gap-1 px-4 py-2 rounded-lg bg-primary-800 theme-fixed text-white text-sm font-bold hover:bg-primary-900">
                    Next lesson: {nextLesson.title} <ChevronRightIcon className="w-4 h-4" />
                  </button>
                ) : <span className="text-sm text-slate-400">You've reached the end of {categoryLabel(category)}.</span>}
              </div>
            </>
          )}
        </main>
      </div>

      {/* ── Lesson modals ── */}
      <LessonFormModal
        open={!!lessonModal}
        lesson={lessonModal === "edit" ? lesson : null}
        nextOrder={nextOrder}
        saving={isCreating || isUpdating}
        onClose={() => setLessonModal(null)}
        onSubmit={(values) => {
          if (lessonModal === "edit" && lesson) {
            updateLesson({ id: lesson.id, body: values }, { onSuccess: () => setLessonModal(null) });
          } else {
            createLesson({ ...values, category, isPublished: false }, {
              onSuccess: (r) => { setLessonModal(null); navigate(r.id); },
            });
          }
        }}
      />

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => lesson && deleteLesson(lesson.id, {
          onSuccess: () => { setConfirmDelete(false); navigate(null); },
          onError:   () => setConfirmDelete(false),
        })}
        title="Delete lesson"
        message={`Delete "${lesson?.title ?? ""}" with all its content, examples, challenges and quiz? Students will no longer see it.`}
        confirmLabel="Delete lesson"
        loading={isDeleting}
        intent="danger"
      />
    </div>
  );
}
