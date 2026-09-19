import { useCallback, useEffect, useState } from "react";
import { useAuthStore } from "@/store";
import type { LessonStep, QuizAnswerResult } from "@/types";

/**
 * Per-student learning progress, kept in this browser's localStorage.
 * It only drives UI hints (ticks, "2 / 5 done"), so losing it is harmless.
 */
export interface LessonProgress {
  visited:          LessonStep[];
  quizAnswers:      Record<string, QuizAnswerResult & { selected: number }>;
  challengesPassed: string[];
  /** Set by the Quiz step once every question has been answered (or there are none). */
  quizDone:         boolean;
}

type ProgressMap = Record<string, LessonProgress>;

const EMPTY: LessonProgress = { visited: [], quizAnswers: {}, challengesPassed: [], quizDone: false };

function storageKey(userId: string | undefined) {
  return `orion.playground.progress.${userId ?? "anonymous"}`;
}

function read(key: string): ProgressMap {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as ProgressMap) : {};
  } catch {
    return {};
  }
}

export function useLessonProgress() {
  const userId = useAuthStore((s) => s.user?.id);
  const key    = storageKey(userId);
  const [map, setMap] = useState<ProgressMap>(() => read(key));

  useEffect(() => { setMap(read(key)); }, [key]);

  const update = useCallback((lessonId: string, fn: (p: LessonProgress) => LessonProgress) => {
    setMap((prev) => {
      const next = { ...prev, [lessonId]: fn(prev[lessonId] ?? EMPTY) };
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage full / blocked */ }
      return next;
    });
  }, [key]);

  const get = useCallback((lessonId: string): LessonProgress => ({ ...EMPTY, ...map[lessonId] }), [map]);

  const markVisited = useCallback((lessonId: string, step: LessonStep) =>
    update(lessonId, (p) => p.visited.includes(step) ? p : { ...p, visited: [...p.visited, step] }),
  [update]);

  const recordQuizAnswer = useCallback((lessonId: string, selected: number, result: QuizAnswerResult) =>
    update(lessonId, (p) => ({ ...p, quizAnswers: { ...p.quizAnswers, [result.questionId]: { ...result, selected } } })),
  [update]);

  const resetQuiz = useCallback((lessonId: string) =>
    update(lessonId, (p) => ({ ...p, quizAnswers: {}, quizDone: false })),
  [update]);

  const markQuizDone = useCallback((lessonId: string) =>
    update(lessonId, (p) => p.quizDone ? p : { ...p, quizDone: true }),
  [update]);

  const recordChallengePassed = useCallback((lessonId: string, challengeId: string) =>
    update(lessonId, (p) => p.challengesPassed.includes(challengeId)
      ? p : { ...p, challengesPassed: [...p.challengesPassed, challengeId] }),
  [update]);

  /** A lesson is complete once every step was opened and the quiz finished. */
  const isComplete = useCallback((lessonId: string) => {
    const p = map[lessonId];
    return !!p && p.visited.length >= 5 && !!p.quizDone;
  }, [map]);

  return { get, markVisited, recordQuizAnswer, resetQuiz, markQuizDone, recordChallengePassed, isComplete };
}

export type LessonProgressApi = ReturnType<typeof useLessonProgress>;
