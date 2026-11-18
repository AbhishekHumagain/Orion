import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useFeatures } from "@/hooks/useFeatures";
import type { AxiosError } from "axios";
import toast from "react-hot-toast";
import { playgroundApi } from "@/api";
import type {
  PlaygroundCategory,
  PlaygroundLesson,
  PlaygroundLessonDetail,
  ExecuteCodeRequest,
  CreateLessonRequest,
  UpdateLessonRequest,
  CreateExampleRequest,
  UpdateExampleRequest,
  SaveExampleRequest,
  SaveExampleResponse,
  ContentBlockRequest,
  ChallengeRequest,
  QuizQuestionRequest,
  WalkthroughStep,
} from "@/types";

// ─── Query keys ───────────────────────────────────────────────────────────────
// Teachers read from /api-bo (drafts + answers), students from /api — keep them apart.

export const playgroundKeys = {
  all:     ["playground"] as const,
  lessons: (category: PlaygroundCategory, asTeacher: boolean) =>
    ["playground", "lessons", category, asTeacher] as const,
  lesson:  (id: string, asTeacher: boolean) =>
    ["playground", "lesson", id, asTeacher] as const,
  allLessons:  (asTeacher: boolean) => ["playground", "lessons", "all", asTeacher] as const,
  allProgress: ["playground", "progress", "all"] as const,
  analytics:   ["playground", "analytics"] as const,
};

/** Pulls a readable message out of an API ProblemDetails / validation response. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const data = (error as AxiosError<Record<string, unknown>>)?.response?.data;
  if (data && typeof data === "object") {
    // FluentValidation → { details: [{ propertyName, errorMessages: [...] }] }
    const details = data.details as { errorMessages?: string[] }[] | undefined;
    const firstDetail = Array.isArray(details) ? details[0]?.errorMessages?.[0] : undefined;
    if (firstDetail) return firstDetail;

    const errors = data.errors;
    if (errors && typeof errors === "object") {
      const first = Object.values(errors as Record<string, unknown>).flat()[0];
      if (typeof first === "string") return first;
      if (first && typeof first === "object" && "message" in first) return String(first.message);
    }
    if (typeof data.detail === "string" && data.detail) return data.detail;
  }
  return fallback;
}

// ─── Read queries ─────────────────────────────────────────────────────────────

/** Normalise any response shape → always a PlaygroundLesson[] */
function normalizeLessons(raw: unknown): PlaygroundLesson[] {
  if (Array.isArray(raw)) return raw as PlaygroundLesson[];
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    for (const key of ["data", "items", "lessons", "results"]) {
      if (Array.isArray(r[key])) return r[key] as PlaygroundLesson[];
    }
  }
  return [];
}

/** Fill in collections the API may omit so components can rely on arrays. */
function normalizeLessonDetail(raw: PlaygroundLessonDetail): PlaygroundLessonDetail {
  return {
    ...raw,
    codeExamples: (raw.codeExamples ?? []).map((e) => ({
      ...e,
      walkthroughSteps: Array.isArray(e.walkthroughSteps) ? e.walkthroughSteps : [],
    })),
    contentBlocks: raw.contentBlocks ?? [],
    challenges:    raw.challenges ?? [],
    quizQuestions: raw.quizQuestions ?? [],
  };
}

export function useLessons(category: PlaygroundCategory, asTeacher: boolean) {
  const { canFetch } = useFeatures();
  return useQuery({
    enabled:   canFetch("Playground"),
    queryKey:  playgroundKeys.lessons(category, asTeacher),
    queryFn:   () => asTeacher
      ? playgroundApi.getLessonsForEdit(category)
      : playgroundApi.getLessons(category),
    select:    normalizeLessons,
    staleTime: 5 * 60 * 1000,
  });
}

/** Every subject's lessons in one request — for pages that span subjects. */
export function useAllLessons(asTeacher: boolean) {
  const { canFetch } = useFeatures();
  return useQuery({
    // Pages that span features (dashboards, the library) must not ask for one that is off.
    enabled:   canFetch("Playground"),
    queryKey:  playgroundKeys.allLessons(asTeacher),
    queryFn:   () => asTeacher
      ? playgroundApi.getLessonsForEdit()
      : playgroundApi.getLessons(),
    select:    normalizeLessons,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Ids of the lessons the signed-in user has completed, across all subjects.
 * `enabled` lets a page that has no use for it (staff views) skip the request.
 */
export function useCompletedLessonIds(enabled: boolean) {
  const { canFetch } = useFeatures();
  return useQuery({
    queryKey:  playgroundKeys.allProgress,
    queryFn:   () => playgroundApi.getProgress(),
    select:    (rows) => new Set(rows.filter((p) => p.isComplete).map((p) => p.lessonId)),
    staleTime: 30 * 1000,
    enabled:   enabled && canFetch("Playground"),
  });
}

/** Student progress across every lesson (teachers and admins). */
export function usePlaygroundAnalytics() {
  return useQuery({
    queryKey:  playgroundKeys.analytics,
    queryFn:   () => playgroundApi.getAnalytics(),
    staleTime: 60 * 1000,
  });
}

export function useLesson(lessonId: string | null, asTeacher: boolean) {
  return useQuery({
    queryKey: playgroundKeys.lesson(lessonId ?? "", asTeacher),
    queryFn:  () => asTeacher
      ? playgroundApi.getLessonForEdit(lessonId!)
      : playgroundApi.getLesson(lessonId!),
    select:   normalizeLessonDetail,
    enabled:  !!lessonId,
  });
}

// ─── Student actions ──────────────────────────────────────────────────────────

export function useExecuteCode() {
  return useMutation({
    mutationFn: (body: ExecuteCodeRequest) => playgroundApi.execute(body),
  });
}

export function useRunChallengeTests() {
  return useMutation({
    mutationFn: ({ challengeId, code }: { challengeId: string; code: string }) =>
      playgroundApi.runChallengeTests(challengeId, code),
    onError: (e) => toast.error(apiErrorMessage(e, "Could not run the tests.")),
  });
}

export function useChallengeSolution() {
  return useMutation({
    mutationFn: (challengeId: string) => playgroundApi.getChallengeSolution(challengeId),
    onError: (e) => toast.error(apiErrorMessage(e, "Could not load the solution.")),
  });
}

export function useAnswerQuiz() {
  return useMutation({
    mutationFn: ({ questionId, selectedOptionIndex }: { questionId: string; selectedOptionIndex: number }) =>
      playgroundApi.answerQuizQuestion(questionId, selectedOptionIndex),
    onError: (e) => toast.error(apiErrorMessage(e, "Could not check your answer.")),
  });
}

// ─── Teacher mutations ────────────────────────────────────────────────────────

/**
 * Shared shape for teacher edits: run the call, refresh every playground query
 * (lesson lists and details, teacher and student views) and toast the outcome.
 */
function useTeacherMutation<TVars, TData = unknown>(
  mutationFn: (vars: TVars) => Promise<TData>,
  success: string,
  failure: string,
) {
  const qc = useQueryClient();
  return useMutation<TData, Error, TVars>({
    mutationFn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: playgroundKeys.all });
      if (success) toast.success(success);
    },
    onError: (e) => toast.error(apiErrorMessage(e, failure)),
  });
}

export const useCreateLesson = () =>
  useTeacherMutation((body: CreateLessonRequest) => playgroundApi.createLesson(body),
    "Lesson created.", "Failed to create lesson.");

export const useUpdateLesson = () =>
  useTeacherMutation(({ id, body }: { id: string; body: UpdateLessonRequest }) => playgroundApi.updateLesson(id, body),
    "Lesson updated.", "Failed to update lesson.");

export const useDeleteLesson = () =>
  useTeacherMutation((id: string) => playgroundApi.deleteLesson(id),
    "Lesson deleted.", "Failed to delete lesson.");

export const usePublishLesson = () =>
  useTeacherMutation(({ id, isPublished }: { id: string; isPublished: boolean }) => playgroundApi.publishLesson(id, isPublished),
    "", "Failed to change visibility.");

export const useCreateExample = () =>
  useTeacherMutation((body: CreateExampleRequest) => playgroundApi.createExample(body),
    "Example added.", "Failed to add example.");

export const useDeleteExample = () =>
  useTeacherMutation((exampleId: string) => playgroundApi.deleteExample(exampleId),
    "Example deleted.", "Failed to delete example.");

export const useUpdateExample = () =>
  useTeacherMutation(({ exampleId, body }: { exampleId: string; body: UpdateExampleRequest }) =>
    playgroundApi.updateExample(exampleId, body),
    "Example updated.", "Failed to update example.");

/**
 * Teacher save — PATCH /api-bo/playground/examples/{id}/save.
 * The backend runs the code and stores stdout as ExpectedOutput.
 */
export const useSaveExample = () =>
  useTeacherMutation<{ exampleId: string; body: SaveExampleRequest }, SaveExampleResponse>(
    ({ exampleId, body }) => playgroundApi.saveExample(exampleId, body),
    "Code saved — output captured automatically.", "Failed to save code.");

export const useUpdateWalkthrough = () =>
  useTeacherMutation(({ exampleId, steps }: { exampleId: string; steps: WalkthroughStep[] }) =>
    playgroundApi.updateWalkthrough(exampleId, steps),
    "Walkthrough saved.", "Failed to save walkthrough.");

export const useSaveBlock = () =>
  useTeacherMutation(({ lessonId, blockId, body }: { lessonId: string; blockId?: string; body: ContentBlockRequest }): Promise<unknown> =>
    blockId ? playgroundApi.updateBlock(blockId, body) : playgroundApi.createBlock(lessonId, body),
    "Block saved.", "Failed to save block.");

/** Silent variant used for re-ordering, where several updates fire at once. */
export const useReorderBlock = () =>
  useTeacherMutation(({ blockId, body }: { blockId: string; body: ContentBlockRequest }) =>
    playgroundApi.updateBlock(blockId, body),
    "", "Failed to move block.");

export const useDeleteBlock = () =>
  useTeacherMutation((blockId: string) => playgroundApi.deleteBlock(blockId),
    "Block deleted.", "Failed to delete block.");

export const useSaveChallenge = () =>
  useTeacherMutation(({ lessonId, challengeId, body }: { lessonId: string; challengeId?: string; body: ChallengeRequest }): Promise<unknown> =>
    challengeId ? playgroundApi.updateChallenge(challengeId, body) : playgroundApi.createChallenge(lessonId, body),
    "Challenge saved.", "Failed to save challenge.");

export const useDeleteChallenge = () =>
  useTeacherMutation((challengeId: string) => playgroundApi.deleteChallenge(challengeId),
    "Challenge deleted.", "Failed to delete challenge.");

export const useSaveQuizQuestion = () =>
  useTeacherMutation(({ lessonId, questionId, body }: { lessonId: string; questionId?: string; body: QuizQuestionRequest }): Promise<unknown> =>
    questionId ? playgroundApi.updateQuizQuestion(questionId, body) : playgroundApi.createQuizQuestion(lessonId, body),
    "Question saved.", "Failed to save question.");

export const useDeleteQuizQuestion = () =>
  useTeacherMutation((questionId: string) => playgroundApi.deleteQuizQuestion(questionId),
    "Question deleted.", "Failed to delete question.");
