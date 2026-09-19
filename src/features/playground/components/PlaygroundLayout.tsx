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
import { LESSON_STEPS, type LessonStep, type PlaygroundCategory, type PlaygroundLesson } from "@/types";
import {
  useCreateLesson, useDeleteLesson, useLesson, useLessons, usePublishLesson, useUpdateLesson,
} from "../hooks/usePlayground";
import { useLessonProgress, type LessonProgressApi } from "../hooks/useLessonProgress";
import { LessonFormModal } from "./LessonFormModal";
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

const CATEGORY_LABEL: Record<PlaygroundCategory, string> = {
  OOP: "OOP", SOLID: "SOLID", DesignPatterns: "Design Patterns",
};

const difficultyStyle = (d: string) =>
  d === "Advanced" ? "bg-red-100 text-error"
  : d === "Intermediate" ? "bg-amber-100 text-warning"
  : "bg-green-100 text-success";

const isStep = (s: string | null): s is LessonStep => LESSON_STEPS.some((x) => x.key === s);

// ─── Lesson sidebar ───────────────────────────────────────────────────────────

function LessonSidebar({
  lessons, selectedId, onSelect, loading, canEdit, onAddLesson, progress,
}: {
  lessons:     PlaygroundLesson[];
  selectedId:  string | null;
  onSelect:    (id: string) => void;
  loading:     boolean;
  canEdit:     boolean;
  onAddLesson: () => void;
  progress:    LessonProgressApi;
}) {
  const done = lessons.filter((l) => progress.isComplete(l.id)).length;

  return (
    <aside className="lg:w-60 flex-none bg-white rounded-xl border border-surface-border p-3 lg:sticky lg:top-4 self-start">
      <div className="flex items-center justify-between px-1 pb-2 text-[10.5px] font-bold uppercase tracking-widest text-slate-400">
        <span>Lessons</span>
        <span>{done} / {lessons.length} done</span>
      </div>
      <div className="mx-1 mb-3 h-1.5 rounded-full bg-surface-subtle overflow-hidden">
        <div className="h-full bg-primary-600 transition-all" style={{ width: `${lessons.length ? (done / lessons.length) * 100 : 0}%` }} />
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Spinner size="md" className="text-primary-500" /></div>
      ) : (
        <ul className="space-y-0.5">
          {lessons.length === 0 && <li className="px-2 py-4 text-sm text-slate-400">No lessons yet.</li>}
          {lessons.map((lesson, i) => {
            const selected = lesson.id === selectedId;
            const complete = progress.isComplete(lesson.id);
            return (
              <li key={lesson.id}>
                <button
                  onClick={() => onSelect(lesson.id)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400",
                    selected ? "bg-primary-700 text-white" : "hover:bg-surface-muted text-slate-700",
                  )}
                >
                  <span className={cn(
                    "flex-none w-5 h-5 rounded-full grid place-items-center text-[10px] font-bold",
                    selected ? "bg-white/20 text-white" : complete ? "bg-success text-white" : "bg-surface-subtle text-slate-500",
                  )}>
                    {complete && !selected ? <CheckIcon className="w-3 h-3" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold leading-snug truncate">{lesson.title}</span>
                    <span className="block text-[10.5px] opacity-70">
                      {lesson.estimatedMinutes} min · {lesson.difficulty}
                      {canEdit && !lesson.isPublished && <span className="ml-1 font-bold text-amber-500">· Draft</span>}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {canEdit && (
        <button onClick={onAddLesson}
                className="mt-2 w-full flex items-center gap-2 px-2.5 py-2 rounded-lg border-t border-surface-subtle text-xs font-bold text-primary-700 hover:bg-primary-50">
          <PlusIcon className="w-3.5 h-3.5" /> Add lesson
        </button>
      )}
    </aside>
  );
}

// ─── Stepper ──────────────────────────────────────────────────────────────────

function Stepper({ current, visited, onSelect }: {
  current: LessonStep; visited: LessonStep[]; onSelect: (s: LessonStep) => void;
}) {
  return (
    <nav className="grid grid-cols-5 gap-1 rounded-xl border border-surface-border bg-white p-1" aria-label="Lesson steps">
      {LESSON_STEPS.map((s, i) => {
        const active = s.key === current;
        const seen   = visited.includes(s.key) && !active;
        return (
          <button
            key={s.key}
            onClick={() => onSelect(s.key)}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors min-w-0",
              active ? "bg-primary-800 text-white" : "text-slate-600 hover:bg-surface-muted",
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

  const lessonIndex = lessons.findIndex((l) => l.id === selectedLessonId);
  const stepIndex   = LESSON_STEPS.findIndex((s) => s.key === step);
  const prevStep    = LESSON_STEPS[stepIndex - 1];
  const nextStep    = LESSON_STEPS[stepIndex + 1];
  const nextLesson  = lessons[lessonIndex + 1];
  const nextOrder   = lessons.reduce((m, l) => Math.max(m, l.orderIndex), 0) + 1;

  return (
    <div className="space-y-4">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{description}</p>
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

      <div className="flex flex-col lg:flex-row gap-4 items-start">
        <LessonSidebar
          lessons={lessons}
          selectedId={selectedLessonId}
          onSelect={(id) => id !== selectedLessonId && navigate(id)}
          loading={lessonsLoading}
          canEdit={canEdit}
          onAddLesson={() => setLessonModal("create")}
          progress={progress}
        />

        <main className="flex-1 min-w-0 space-y-4 w-full">
          {lessonLoading && selectedLessonId ? (
            <div className="flex justify-center py-24"><Spinner size="lg" className="text-primary-500" /></div>
          ) : lessonError ? (
            <p className="py-24 text-center text-sm text-red-500">Failed to load lesson.</p>
          ) : !lesson ? (
            <p className="py-24 text-center text-sm text-slate-400">
              {lessonsLoading ? "" : lessons.length ? "Select a lesson to start." : canEdit ? "Add the first lesson to get started." : "No lessons have been published yet."}
            </p>
          ) : (
            <>
              {/* Lesson header */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-black uppercase tracking-widest text-primary-700">
                    {CATEGORY_LABEL[category]} · Lesson {lessonIndex + 1} of {lessons.length}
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
                          className="flex items-center gap-1 px-4 py-2 rounded-lg bg-primary-800 text-white text-sm font-bold hover:bg-primary-900">
                    Continue to {nextStep.label} <ChevronRightIcon className="w-4 h-4" />
                  </button>
                ) : nextLesson ? (
                  <button onClick={() => navigate(nextLesson.id)}
                          className="flex items-center gap-1 px-4 py-2 rounded-lg bg-primary-800 text-white text-sm font-bold hover:bg-primary-900">
                    Next lesson: {nextLesson.title} <ChevronRightIcon className="w-4 h-4" />
                  </button>
                ) : <span className="text-sm text-slate-400">You've reached the end of {CATEGORY_LABEL[category]}.</span>}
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
