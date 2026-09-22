import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { PlaygroundLesson } from "@/types";
import { DIFFICULTIES, Field, SelectInput, TextArea, TextInput } from "./editors/fields";

export interface LessonFormValues {
  title:            string;
  description:      string;
  difficulty:       string;
  estimatedMinutes: number;
  orderIndex:       number;
}

interface Props {
  open:      boolean;
  /** Lesson being edited; omit to create a new one. */
  lesson?:   PlaygroundLesson | null;
  nextOrder: number;
  saving?:   boolean;
  onClose:   () => void;
  onSubmit:  (data: LessonFormValues) => void;
}

export function LessonFormModal({ open, lesson, nextOrder, saving, onClose, onSubmit }: Props) {
  const [title, setTitle]             = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty]   = useState("Beginner");
  const [minutes, setMinutes]         = useState("10");
  const [error, setError]             = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(lesson?.title ?? "");
    setDescription(lesson?.description ?? "");
    setDifficulty(lesson?.difficulty ?? "Beginner");
    setMinutes(String(lesson?.estimatedMinutes ?? 10));
    setError(null);
  }, [open, lesson]);

  const handleSubmit = () => {
    const mins = Number(minutes);
    if (!title.trim() || !description.trim()) { setError("Title and description are required."); return; }
    if (!Number.isInteger(mins) || mins < 1) { setError("Estimated minutes must be a whole number."); return; }
    onSubmit({
      title:            title.trim(),
      description:      description.trim(),
      difficulty,
      estimatedMinutes: mins,
      orderIndex:       lesson?.orderIndex ?? nextOrder,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={lesson ? "Edit lesson" : "Add new lesson"}
      footer={
        <>
          {error && <span className="mr-auto text-sm text-red-500">{error}</span>}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} loading={saving}>{lesson ? "Save changes" : "Create lesson"}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Title">
          <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Classes and Objects" />
        </Field>
        <Field label="Short description" hint="Shown under the lesson title.">
          <TextArea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Difficulty">
            <SelectInput value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
            </SelectInput>
          </Field>
          <Field label="Estimated minutes">
            <TextInput type="number" min={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
