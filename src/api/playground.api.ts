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

const BASE = "/playground";

export const playgroundApi = {
  // ─── Execute code ────────────────────────────────────────────────────────────
  execute: (body: ExecuteCodeRequest) =>
    apiClient.post<ApiResponse<ExecuteCodeResponse>>(`${BASE}/execute`, body).then((r) => r.data),

  // ─── Lessons ─────────────────────────────────────────────────────────────────
  getLessons: (category: PlaygroundCategory) =>
    apiClient
      .get<ApiResponse<PlaygroundLesson[]>>(`${BASE}/lessons`, { params: { category } })
      .then((r) => r.data),

  getLesson: (lessonId: string) =>
    apiClient
      .get<ApiResponse<PlaygroundLessonDetail>>(`${BASE}/lessons/${lessonId}`)
      .then((r) => r.data),

  // ─── Snippets ─────────────────────────────────────────────────────────────────
  getSnippets: () =>
    apiClient.get<ApiResponse<CodeSnippet[]>>(`${BASE}/snippets`).then((r) => r.data),

  saveSnippet: (body: SaveSnippetRequest) =>
    apiClient.post<ApiResponse<CodeSnippet>>(`${BASE}/snippets`, body).then((r) => r.data),

  deleteSnippet: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`${BASE}/snippets/${id}`).then((r) => r.data),
};
