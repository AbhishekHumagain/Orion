import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { ChallengeTestCase, PlaygroundChallenge } from "@/types";
import { CodeEditor } from "../learn/CodeEditor";
import { useSaveChallenge } from "../../hooks/usePlayground";
import { AddButton, CHALLENGE_DIFFICULTIES, Field, ItemToolbar, SelectInput, TextArea, TextInput, lines } from "./fields";

interface Draft {
  title:        string;
  difficulty:   string;
  instructions: string;
  starterCode:  string;
  solutionCode: string;
  hints:        string;
  testCases:    ChallengeTestCase[];
}

const EMPTY: Draft = {
  title: "", difficulty: "Easy", instructions: "",
  starterCode: "# Starter code students begin with\n",
  solutionCode: "# Reference solution\n",
  hints: "", testCases: [{ name: "", code: "", expectedOutput: "" }],
};

const toDraft = (c?: PlaygroundChallenge | null): Draft => c ? {
  title:        c.title,
  difficulty:   c.difficulty,
  instructions: c.instructions,
  starterCode:  c.starterCode,
  solutionCode: c.solutionCode ?? "",
  hints:        c.hints.join("\n"),
  testCases:    c.testCases.length ? c.testCases : EMPTY.testCases,
} : EMPTY;

interface Props {
  open:      boolean;
  onClose:   () => void;
  lessonId:  string;
  challenge?: PlaygroundChallenge | null;
  nextOrder: number;
}

export function ChallengeFormModal({ open, onClose, lessonId, challenge, nextOrder }: Props) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const { mutate: save, isPending } = useSaveChallenge();

  useEffect(() => { if (open) { setDraft(toDraft(challenge)); setError(null); } }, [open, challenge]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setTest = (i: number, patch: Partial<ChallengeTestCase>) =>
    set("testCases", draft.testCases.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));

  const handleSave = () => {
    if (!draft.title.trim() || !draft.instructions.trim()) { setError("Title and instructions are required."); return; }
    if (!draft.solutionCode.trim()) { setError("A reference solution is required."); return; }
    const tests = draft.testCases.filter((t) => t.name.trim() || t.code.trim());
    if (tests.length === 0 || tests.some((t) => !t.name.trim() || !t.code.trim())) {
      setError("Every test case needs a name and test code."); return;
    }
    save(
      {
        lessonId,
        challengeId: challenge?.id,
        body: {
          title:        draft.title.trim(),
          instructions: draft.instructions.trim(),
          difficulty:   draft.difficulty,
          starterCode:  draft.starterCode,
          solutionCode: draft.solutionCode,
          hints:        lines(draft.hints),
          testCases:    tests.map((t) => ({ name: t.name.trim(), code: t.code, expectedOutput: t.expectedOutput })),
          orderIndex:   challenge?.orderIndex ?? nextOrder,
        },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="full"
      title={challenge ? "Edit challenge" : "Add Try It challenge"}
      footer={
        <>
          {error && <span className="mr-auto text-sm text-red-500">{error}</span>}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} loading={isPending}>Save challenge</Button>
        </>
      }
    >
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <div className="grid grid-cols-[1fr_180px] gap-3">
          <Field label="Title"><TextInput value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Safe withdrawals" /></Field>
          <Field label="Difficulty">
            <SelectInput value={draft.difficulty} onChange={(e) => set("difficulty", e.target.value)}>
              {CHALLENGE_DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
            </SelectInput>
          </Field>
        </div>
        <Field label="Instructions" hint="Markdown supported. Tell students exactly what to build and what methods should return.">
          <TextArea rows={6} value={draft.instructions} onChange={(e) => set("instructions", e.target.value)} />
        </Field>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Field label="Starter code (what students see first)">
            <div className="h-64 rounded-lg overflow-hidden border border-slate-200">
              <CodeEditor value={draft.starterCode} onChange={(v) => set("starterCode", v)} />
            </div>
          </Field>
          <Field label="Reference solution (hidden until revealed)">
            <div className="h-64 rounded-lg overflow-hidden border border-slate-200">
              <CodeEditor value={draft.solutionCode} onChange={(v) => set("solutionCode", v)} />
            </div>
          </Field>
        </div>

        <Field label="Hints" hint="One per line — students unlock them one at a time.">
          <TextArea rows={3} value={draft.hints} onChange={(e) => set("hints", e.target.value)} />
        </Field>

        <div>
          <p className="text-xs font-semibold text-slate-700">Test cases</p>
          <p className="text-[11px] text-slate-400 mb-2">
            The student's code runs first (its own prints are ignored), then the test code runs. Its printed output must match the expected output exactly.
          </p>
          <div className="space-y-3">
            {draft.testCases.map((t, i) => (
              <div key={i} className="rounded-xl border border-surface-border p-3">
                <div className="flex items-center gap-3">
                  <TextInput value={t.name} onChange={(e) => setTest(i, { name: e.target.value })} placeholder="Test name, e.g. rejects negative deposits" />
                  <ItemToolbar onDelete={draft.testCases.length > 1 ? () => set("testCases", draft.testCases.filter((_, idx) => idx !== i)) : undefined} />
                </div>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <Field label="Test code">
                    <TextArea rows={4} mono value={t.code} onChange={(e) => setTest(i, { code: e.target.value })}
                              placeholder={'acct = BankAccount(100)\nacct.withdraw(500)\nprint(acct.get_balance())'} />
                  </Field>
                  <Field label="Expected output">
                    <TextArea rows={4} mono value={t.expectedOutput} onChange={(e) => setTest(i, { expectedOutput: e.target.value })} />
                  </Field>
                </div>
              </div>
            ))}
            {draft.testCases.length < 10 && (
              <AddButton onClick={() => set("testCases", [...draft.testCases, { name: "", code: "", expectedOutput: "" }])}>
                Add test case
              </AddButton>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
