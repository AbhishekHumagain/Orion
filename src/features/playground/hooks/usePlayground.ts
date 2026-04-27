import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { playgroundApi } from "@/api";
import type {
  PlaygroundCategory,
  PlaygroundLesson,
  PlaygroundLessonDetail,
  ExecuteCodeRequest,
  CreateLessonRequest,
  CreateExampleRequest,
  UpdateExampleRequest,
  SaveExampleRequest,
  SaveExampleResponse,
} from "@/types";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const playgroundKeys = {
  all:     ["playground"] as const,
  lessons: (category: PlaygroundCategory) => ["playground", "lessons", category] as const,
  lesson:  (id: string)                   => ["playground", "lesson", id] as const,
};

// ─── Read queries (Student + Teacher) ─────────────────────────────────────────

/** Normalise any response shape → always a PlaygroundLesson[] */
function normalizeLessons(raw: unknown): PlaygroundLesson[] {
  if (Array.isArray(raw)) return raw as PlaygroundLesson[];
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    // Handle { data: [...] }, { items: [...] }, { lessons: [...] }
    for (const key of ["data", "items", "lessons", "results"]) {
      if (Array.isArray(r[key])) return r[key] as PlaygroundLesson[];
    }
  }
  return [];
}

/** Normalise lesson detail — handle { data: {...} } or plain object */
function normalizeLessonDetail(raw: unknown): PlaygroundLessonDetail {
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    // Unwrap { data: { id, ... } }
    if (r.data && typeof r.data === "object" && "id" in (r.data as object)) {
      return r.data as PlaygroundLessonDetail;
    }
    // Already a lesson detail
    if ("id" in r) return r as unknown as PlaygroundLessonDetail;
  }
  return raw as PlaygroundLessonDetail;
}

export function useLessons(category: PlaygroundCategory) {
  return useQuery({
    queryKey:  playgroundKeys.lessons(category),
    queryFn:   () => playgroundApi.getLessons(category),
    select:    normalizeLessons,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLesson(lessonId: string | null) {
  return useQuery({
    queryKey: playgroundKeys.lesson(lessonId ?? ""),
    queryFn:  () => playgroundApi.getLesson(lessonId!),
    select:   normalizeLessonDetail,
    enabled:  !!lessonId,
  });
}

// ─── Execute (Student + Teacher) ──────────────────────────────────────────────

export function useExecuteCode() {
  return useMutation({
    mutationFn: (body: ExecuteCodeRequest) => playgroundApi.execute(body),
  });
}

// ─── Teacher: create lesson  POST /api-bo/playground/lessons ─────────────────

export function useCreateLesson(category: PlaygroundCategory) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateLessonRequest) => playgroundApi.createLesson(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: playgroundKeys.lessons(category) });
      toast.success("Lesson created.");
    },
    onError: () => toast.error("Failed to create lesson."),
  });
}

// ─── Teacher: create example  POST /api-bo/playground/examples ───────────────

export function useCreateExample(lessonId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateExampleRequest) => playgroundApi.createExample(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: playgroundKeys.lesson(lessonId) });
      toast.success("Example added.");
    },
    onError: () => toast.error("Failed to add example."),
  });
}

// ─── Teacher: delete example  DELETE /api-bo/playground/examples/{id} ───────

export function useDeleteExample(lessonId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (exampleId) => playgroundApi.deleteExample(exampleId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: playgroundKeys.lesson(lessonId) });
      toast.success("Example deleted.");
    },
    onError: () => toast.error("Failed to delete example."),
  });
}

// ─── Teacher: full update  PUT /api-bo/playground/examples/{id} ──────────────

export function useUpdateExample(lessonId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ exampleId, body }: { exampleId: string; body: UpdateExampleRequest }) =>
      playgroundApi.updateExample(exampleId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: playgroundKeys.lesson(lessonId) });
      toast.success("Example updated.");
    },
    onError: () => toast.error("Failed to update example."),
  });
}

// ─── Teacher: save after testing  PATCH /api-bo/playground/examples/{id}/save ─
// Teacher workflow: edit code → run (preview) → Save to DB
// The backend executes the code, captures stdout, stores it as ExpectedOutput.
// Returns { code, expectedOutput, output? } — frontend can show the captured output.

export function useSaveExample(lessonId: string) {
  const qc = useQueryClient();
  return useMutation<
    SaveExampleResponse,
    Error,
    { exampleId: string; body: SaveExampleRequest }
  >({
    mutationFn: ({ exampleId, body }) => playgroundApi.saveExample(exampleId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: playgroundKeys.lesson(lessonId) });
      toast.success("Code saved — output captured automatically.");
    },
    onError: () => toast.error("Failed to save code."),
  });
}
