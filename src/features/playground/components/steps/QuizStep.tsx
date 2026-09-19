import { useEffect, useState } from "react";
import { CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/solid";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog/ConfirmDialog";
import { cn } from "@/lib/utils";
import type { PlaygroundLessonDetail, QuizAnswerResult, PlaygroundQuizQuestion } from "@/types";
import { Markdown } from "../learn/Markdown";
import { QuizQuestionFormModal } from "../editors/QuizQuestionFormModal";
import { AddButton, ItemToolbar } from "../editors/fields";
import { useAnswerQuiz, useDeleteQuizQuestion } from "../../hooks/usePlayground";
import type { LessonProgressApi } from "../../hooks/useLessonProgress";

interface Props {
  lesson:   PlaygroundLessonDetail;
  canEdit:  boolean;
  progress: LessonProgressApi;
}

/** Quiz step: multiple-choice questions checked one at a time, with explanations. */
export function QuizStep({ lesson, canEdit, progress }: Props) {
  const questions = [...lesson.quizQuestions].sort((a, b) => a.orderIndex - b.orderIndex);
  const answers   = progress.get(lesson.id).quizAnswers;
  const answered  = questions.filter((q) => q.id in answers);
  const correct   = answered.filter((q) => answers[q.id].isCorrect).length;
  const allDone   = answered.length === questions.length;

  const [editing, setEditing]   = useState<PlaygroundQuizQuestion | null>(null);
  const [adding, setAdding]     = useState(false);
  const [deleting, setDeleting] = useState<PlaygroundQuizQuestion | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const { mutate: answer }      = useAnswerQuiz();
  const { mutate: remove, isPending: isDeleting } = useDeleteQuizQuestion();

  const { markQuizDone } = progress;
  useEffect(() => { if (allDone) markQuizDone(lesson.id); }, [allDone, lesson.id, markQuizDone]);

  const choose = (q: PlaygroundQuizQuestion, selected: number) => {
    if (q.id in answers || pendingId) return;
    // Teachers already have the answer key, so check locally (works for drafts too).
    if (q.correctOptionIndex != null) {
      const result: QuizAnswerResult = {
        questionId: q.id, isCorrect: selected === q.correctOptionIndex,
        correctOptionIndex: q.correctOptionIndex, explanation: q.explanation ?? "",
      };
      progress.recordQuizAnswer(lesson.id, selected, result);
      return;
    }
    setPendingId(q.id);
    answer({ questionId: q.id, selectedOptionIndex: selected }, {
      onSuccess: (r) => progress.recordQuizAnswer(lesson.id, selected, r),
      onSettled: () => setPendingId(null),
    });
  };

  const nextOrder = questions.reduce((m, q) => Math.max(m, q.orderIndex), 0) + 1;

  if (questions.length === 0 && !canEdit) {
    return (
      <div className="rounded-xl border border-dashed border-surface-border bg-white p-10 text-center text-sm text-slate-400">
        There's no quiz for this lesson yet — you're done! 🎉
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
      <div className="space-y-4 min-w-0">
        {questions.map((q, qi) => {
          const a = answers[q.id];
          return (
            <section key={q.id} className="group relative rounded-xl border border-surface-border bg-white p-4">
              {canEdit && (
                <ItemToolbar className="absolute top-2 right-2" onEdit={() => setEditing(q)} onDelete={() => setDeleting(q)} />
              )}
              <p className="text-[10.5px] font-black uppercase tracking-widest text-primary-700">Question {qi + 1} of {questions.length}</p>
              <Markdown className="mt-1 text-[15px] font-semibold text-slate-900 pr-16">{q.question}</Markdown>
              {q.codeSnippet && (
                <pre className="mt-3 rounded-lg bg-[#1e1f1c] px-4 py-3 font-mono text-[13px] leading-6 text-slate-100 overflow-x-auto">{q.codeSnippet}</pre>
              )}

              <div className="mt-3 grid gap-2">
                {q.options.map((opt, oi) => {
                  const isKey      = canEdit && q.correctOptionIndex === oi;
                  const isSelected = a?.selected === oi;
                  const isRight    = a && a.correctOptionIndex === oi;
                  return (
                    <button
                      key={oi}
                      onClick={() => choose(q, oi)}
                      disabled={!!a || pendingId === q.id}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-[13.5px] transition-colors",
                        !a && "border-surface-border hover:border-primary-400 hover:bg-primary-50",
                        isRight && "border-green-400 bg-green-50",
                        a && isSelected && !isRight && "border-red-300 bg-red-50",
                        a && !isSelected && !isRight && "border-surface-border opacity-60",
                        !a && isKey && "border-green-300 border-dashed",
                      )}
                    >
                      <span className={cn(
                        "flex-none w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold",
                        isRight ? "bg-success text-white" : a && isSelected ? "bg-error text-white" : "bg-surface-subtle text-slate-600",
                      )}>
                        {String.fromCharCode(65 + oi)}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {isRight && <CheckCircleIcon className="w-5 h-5 text-success" />}
                      {a && isSelected && !isRight && <XCircleIcon className="w-5 h-5 text-error" />}
                      {!a && isKey && <span className="text-[11px] font-bold text-success">answer key</span>}
                    </button>
                  );
                })}
              </div>

              {a && (
                <div className={cn("mt-3 rounded-lg border px-3 py-2 text-[13px]",
                  a.isCorrect ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50")}>
                  <b>{a.isCorrect ? "Correct! " : "Not quite. "}</b>
                  <Markdown className="inline text-[13px] [&>p]:inline">{a.explanation}</Markdown>
                </div>
              )}
            </section>
          );
        })}
        {canEdit && <AddButton onClick={() => setAdding(true)}>Add question</AddButton>}
      </div>

      {/* Score card */}
      <aside className="rounded-xl border border-surface-border bg-white p-4 xl:sticky xl:top-4">
        <h3 className="text-[13px] font-black text-slate-900">Your score</h3>
        <p className="mt-1 text-3xl font-black text-primary-800">{correct}<span className="text-lg text-slate-400"> / {questions.length}</span></p>
        <div className="mt-2 h-1.5 rounded-full bg-surface-subtle overflow-hidden">
          <div className="h-full bg-primary-600 transition-all" style={{ width: `${questions.length ? (answered.length / questions.length) * 100 : 0}%` }} />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {allDone
            ? correct === questions.length ? "Perfect score — lesson complete! 🎉" : "Lesson complete. Review the explanations above, or retake the quiz."
            : `${answered.length} of ${questions.length} answered`}
        </p>
        {answered.length > 0 && (
          <button onClick={() => progress.resetQuiz(lesson.id)} className="mt-3 text-xs font-bold text-primary-700 hover:underline">
            Retake quiz
          </button>
        )}
      </aside>

      {canEdit && (
        <>
          <QuizQuestionFormModal
            open={adding || !!editing}
            onClose={() => { setAdding(false); setEditing(null); }}
            lessonId={lesson.id}
            question={editing}
            nextOrder={nextOrder}
          />
          <ConfirmDialog
            open={!!deleting}
            onClose={() => setDeleting(null)}
            onConfirm={() => deleting && remove(deleting.id, { onSettled: () => setDeleting(null) })}
            title="Delete question"
            message="Delete this quiz question?"
            confirmLabel="Delete"
            loading={isDeleting}
            intent="danger"
          />
        </>
      )}
    </div>
  );
}
