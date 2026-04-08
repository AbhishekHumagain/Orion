import { apiClient } from "./client";
import type {
  ApiResponse,
  ExecuteCodeRequest,
  ExecuteCodeResponse,
  CodeSnippet,
  SaveSnippetRequest,
  PlaygroundCategory,
  PlaygroundLesson,
  PlaygroundLessonDetail,
} from "@/types";
// Note: ApiResponse is still used by the snippets endpoints

const BASE = "/playground";

export const playgroundApi = {
  // ─── Execute code ────────────────────────────────────────────────────────────
  // Returns plain ExecuteCodeResponse (no ApiResponse wrapper)
  execute: (body: ExecuteCodeRequest) =>
    apiClient.post<ExecuteCodeResponse>(`${BASE}/execute`, body).then((r) => r.data),

  // ─── Lessons ─────────────────────────────────────────────────────────────────
  // NOTE: these endpoints return the payload directly (no ApiResponse wrapper)
  getLessons: (category: PlaygroundCategory) =>
    apiClient
      .get<PlaygroundLesson[]>(`${BASE}/lessons`, { params: { category } })
      .then((r) => r.data),

  getLesson: (lessonId: string) =>
    apiClient
      .get<PlaygroundLessonDetail>(`${BASE}/lessons/${lessonId}`)
      .then((r) => r.data),

  // ─── Snippets ─────────────────────────────────────────────────────────────────
  getSnippets: () =>
    apiClient.get<ApiResponse<CodeSnippet[]>>(`${BASE}/snippets`).then((r) => r.data),

  saveSnippet: (body: SaveSnippetRequest) =>
    apiClient.post<ApiResponse<CodeSnippet>>(`${BASE}/snippets`, body).then((r) => r.data),

  deleteSnippet: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`${BASE}/snippets/${id}`).then((r) => r.data),
};
