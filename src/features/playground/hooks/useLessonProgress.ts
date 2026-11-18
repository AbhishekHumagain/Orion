import { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { playgroundApi } from "@/api";
import type { LessonProgressResponse, LessonStep, PlaygroundCategory, QuizAnswerResult } from "@/types";
import { apiErrorMessage, playgroundKeys } from "./usePlayground";

/**
 * The signed-in user's learning progress, stored on the server so it follows them
 * to any device. Quiz answers and passed challenges are saved by the server when
 * they happen; this hook mirrors them into the cache right away so the UI doesn't wait.
 */
export interface LessonProgress {
  visited:          LessonStep[];
  quizAnswers:      Record<string, QuizAnswerResult & { selected: number }>;
  challengesPassed: string[];
  quizDone:         boolean;
}

const EMPTY: LessonProgress = { visited: [], quizAnswers: {}, challengesPassed: [], quizDone: false };

export const progressKey = (category: PlaygroundCategory) => ["playground", "progress", category] as const;

type ProgressList = LessonProgressResponse[];

/** Apply a change to one lesson's cached progress, creating the entry if needed. */
function patch(list: ProgressList | undefined, lessonId: string, fn: (p: LessonProgressResponse) => LessonProgressResponse) {
  const current = list ?? [];
  const existing = current.find((p) => p.lessonId === lessonId) ?? {
    lessonId, visitedSteps: [], quizAnswers: [], challengesPassed: [], quizDone: false, isComplete: false,
  };
  return [...current.filter((p) => p.lessonId !== lessonId), fn(existing)];
}

export function useLessonProgress(category: PlaygroundCategory) {
  const qc  = useQueryClient();
  const key = progressKey(category);

  const { data } = useQuery({
    queryKey:  key,
    queryFn:   () => playgroundApi.getProgress(category),
    staleTime: 30 * 1000,
  });

  const byLesson = useMemo(() => new Map((data ?? []).map((p) => [p.lessonId, p])), [data]);

  const refresh = useCallback(() => {
    // The cross-subject summary (index page, dashboard) reads the same rows.
    qc.invalidateQueries({ queryKey: playgroundKeys.allProgress });
    return qc.invalidateQueries({ queryKey: key });
  },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [qc, category]);

  const setCache = useCallback((lessonId: string, fn: (p: LessonProgressResponse) => LessonProgressResponse) =>
    qc.setQueryData<ProgressList>(key, (list) => patch(list, lessonId, fn)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [qc, category]);

  const { mutate: sendVisited } = useMutation({
    mutationFn: ({ lessonId, step }: { lessonId: string; step: LessonStep }) =>
      playgroundApi.markStepVisited(lessonId, step),
    // Background bookkeeping, not something the user asked for: if it fails there is
    // nothing for them to do, and the step is recorded the next time it is opened.
    // (Two first visits to a lesson arriving together can collide on the server; one
    // wins, and that is the one that matters.) Handled here so the app-wide "a save
    // failed" message does not fire for it.
    onError:   () => {},
    onSettled: refresh,
  });

  const { mutate: sendResetQuiz } = useMutation({
    mutationFn: (lessonId: string) => playgroundApi.resetQuiz(lessonId),
    onError:    (e) => toast.error(apiErrorMessage(e, "Could not reset the quiz.")),
    onSettled:  refresh,
  });

  const get = useCallback((lessonId: string): LessonProgress => {
    const p = byLesson.get(lessonId);
    if (!p) return EMPTY;
    return {
      visited:          p.visitedSteps,
      quizAnswers:      Object.fromEntries(p.quizAnswers.map((a) => [a.questionId, a])),
      challengesPassed: p.challengesPassed,
      quizDone:         p.quizDone,
    };
  }, [byLesson]);

  const markVisited = useCallback((lessonId: string, step: LessonStep) => {
    if (byLesson.get(lessonId)?.visitedSteps.includes(step)) return;
    setCache(lessonId, (p) => ({ ...p, visitedSteps: [...p.visitedSteps, step] }));
    sendVisited({ lessonId, step });
  }, [byLesson, setCache, sendVisited]);

  /** The server already saved the answer (POST /quiz/{id}/answer); just reflect it and re-sync. */
  const recordQuizAnswer = useCallback((lessonId: string, selected: number, result: QuizAnswerResult) => {
    setCache(lessonId, (p) => ({
      ...p,
      quizAnswers: [...p.quizAnswers.filter((a) => a.questionId !== result.questionId), { ...result, selected }],
    }));
    refresh();
  }, [setCache, refresh]);

  const resetQuiz = useCallback((lessonId: string) => {
    setCache(lessonId, (p) => ({ ...p, quizAnswers: [], quizDone: false, isComplete: false }));
    sendResetQuiz(lessonId);
  }, [setCache, sendResetQuiz]);

  /** The server records a pass when all tests succeed; mirror it and re-sync. */
  const recordChallengePassed = useCallback((lessonId: string, challengeId: string) => {
    setCache(lessonId, (p) => p.challengesPassed.includes(challengeId)
      ? p : { ...p, challengesPassed: [...p.challengesPassed, challengeId] });
    refresh();
  }, [setCache, refresh]);

  const isComplete = useCallback((lessonId: string) => !!byLesson.get(lessonId)?.isComplete, [byLesson]);

  return { get, markVisited, recordQuizAnswer, resetQuiz, recordChallengePassed, isComplete };
}

export type LessonProgressApi = ReturnType<typeof useLessonProgress>;
