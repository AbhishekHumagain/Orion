import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { PlaygroundQuizQuestion } from "@/types";
import { useSaveQuizQuestion } from "../../hooks/usePlayground";
import { Field, ItemToolbar, TextArea, TextInput } from "./fields";

interface Draft {
  question:    string;
  codeSnippet: string;
  options:     string[];
  correct:     number;
  explanation: string;
}

const EMPTY: Draft = { question: "", codeSnippet: "", options: ["", "", "", ""], correct: 0, explanation: "" };

interface Props {
  open:      boolean;
  onClose:   () => void;
  lessonId:  string;
  question?: PlaygroundQuizQuestion | null;
  nextOrder: number;
}

export function QuizQuestionFormModal({ open, onClose, lessonId, question, nextOrder }: Props) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const { mutate: save, isPending } = useSaveQuizQuestion();

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDraft(question ? {
      question:    question.question,
      codeSnippet: question.codeSnippet ?? "",
      options:     [...question.options],
      correct:     question.correctOptionIndex ?? 0,
      explanation: question.explanation ?? "",
    } : EMPTY);
  }, [open, question]);

  const setOption = (i: number, value: string) =>
    setDraft((d) => ({ ...d, options: d.options.map((o, idx) => (idx === i ? value : o)) }));

  const removeOption = (i: number) =>
    setDraft((d) => ({
      ...d,
      options: d.options.filter((_, idx) => idx !== i),
      correct: d.correct === i ? 0 : d.correct > i ? d.correct - 1 : d.correct,
    }));

  const handleSave = () => {
    const options = draft.options.map((o) => o.trim());
    if (!draft.question.trim() || !draft.explanation.trim()) { setError("Question and explanation are required."); return; }
    if (options.length < 2 || options.some((o) => !o)) { setError("Fill in every option (at least two)."); return; }
    save(
      {
        lessonId,
        questionId: question?.id,
        body: {
          question:           draft.question.trim(),
          codeSnippet:        draft.codeSnippet.trim() || null,
          options,
          correctOptionIndex: draft.correct,
          explanation:        draft.explanation.trim(),
          orderIndex:         question?.orderIndex ?? nextOrder,
        },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={question ? "Edit question" : "Add quiz question"}
      footer={
        <>
          {error && <span className="mr-auto text-sm text-red-500">{error}</span>}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} loading={isPending}>Save question</Button>
        </>
      }
    >
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <Field label="Question">
          <TextArea rows={2} value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })} />
        </Field>
        <Field label="Code snippet (optional)" hint="Shown under the question, e.g. for “what does this print?”">
          <TextArea rows={4} mono value={draft.codeSnippet} onChange={(e) => setDraft({ ...draft, codeSnippet: e.target.value })} />
        </Field>
        <div>
          <p className="text-xs font-semibold text-slate-700 mb-1">Options <span className="font-normal text-slate-400">— select the correct one</span></p>
          <div className="space-y-2">
            {draft.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correct"
                  checked={draft.correct === i}
                  onChange={() => setDraft({ ...draft, correct: i })}
                  className="accent-primary-700"
                  aria-label={`Option ${i + 1} is correct`}
                />
                <TextInput
                  value={o}
                  onChange={(e) => setOption(i, e.target.value)}
                  placeholder={`Option ${i + 1}`}
                  className={cn(draft.correct === i && "border-green-400 bg-green-50")}
                />
                <ItemToolbar onDelete={draft.options.length > 2 ? () => removeOption(i) : undefined} />
              </div>
            ))}
          </div>
          {draft.options.length < 6 && (
            <button type="button" onClick={() => setDraft({ ...draft, options: [...draft.options, ""] })}
                    className="mt-2 text-xs font-bold text-primary-700 hover:underline">
              + Add option
            </button>
          )}
        </div>
        <Field label="Explanation" hint="Shown after the student answers.">
          <TextArea rows={3} value={draft.explanation} onChange={(e) => setDraft({ ...draft, explanation: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}
