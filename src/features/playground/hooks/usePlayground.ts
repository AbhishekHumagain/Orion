import { useQuery, useMutation } from "@tanstack/react-query";
import { playgroundApi } from "@/api";
import type { PlaygroundCategory, ExecuteCodeRequest } from "@/types";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const playgroundKeys = {
  all:     ["playground"] as const,
  lessons: (category: PlaygroundCategory) => ["playground", "lessons", category] as const,
  lesson:  (id: string)                   => ["playground", "lesson", id] as const,
};

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useLessons(category: PlaygroundCategory) {
  return useQuery({
    queryKey: playgroundKeys.lessons(category),
    queryFn:  () => playgroundApi.getLessons(category),
    select:   (res) => res.data,
    staleTime: 5 * 60 * 1000, // 5 min
  });
}

export function useLesson(lessonId: string | null) {
  return useQuery({
    queryKey: playgroundKeys.lesson(lessonId ?? ""),
    queryFn:  () => playgroundApi.getLesson(lessonId!),
    select:   (res) => res.data,
    enabled:  !!lessonId,
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useExecuteCode() {
  return useMutation({
    mutationFn: (body: ExecuteCodeRequest) => playgroundApi.execute(body),
  });
}
