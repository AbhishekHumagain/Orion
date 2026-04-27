import { apiClient, BASE_URL } from "./client";
import type {
  ApiResponse,
  ExecuteCodeRequest,
  ExecuteCodeResponse,
  CodeSnippet,
  SaveSnippetRequest,
  PlaygroundCategory,
  PlaygroundLesson,
  PlaygroundLessonDetail,
  CreateLessonRequest,
  CreateExampleRequest,
  UpdateExampleRequest,
  SaveExampleRequest,
  SaveExampleResponse,
} from "@/types";

// Public routes live under /api/playground  (apiClient baseURL = BASE_URL/api)
const PUB = "/playground";

// Admin routes live under /api-bo/playground — use the full backend URL so
// requests go directly to the API server, consistent with all other apiClient calls.
const BO = `${BASE_URL}/api-bo/playground`;

export const playgroundApi = {
  // ─── Execute  (Student + Teacher — POST /api/playground/execute) ─────────────
  execute: (body: ExecuteCodeRequest) =>
    apiClient
      .post<ExecuteCodeResponse>(`${PUB}/execute`, body)
      .then((r) => r.data),

  // ─── Lessons — read  (Student + Teacher) ─────────────────────────────────────
  getLessons: (category: PlaygroundCategory) =>
    apiClient
      .get<PlaygroundLesson[]>(`${PUB}/lessons`, { params: { category } })
      .then((r) => r.data),

  getLesson: (lessonId: string) =>
    apiClient
      .get<PlaygroundLessonDetail>(`${PUB}/lessons/${lessonId}`)
      .then((r) => r.data),

  // ─── Lessons — create  (Teacher / SuperAdmin — POST /api-bo/playground/lessons)
  createLesson: (body: CreateLessonRequest) =>
    apiClient
      .post<PlaygroundLesson>(`${BO}/lessons`, body)
      .then((r) => r.data),

  // ─── Examples — create  (Teacher / SuperAdmin — POST /api-bo/playground/examples)
  // lessonId is included in the body per the Swagger spec
  createExample: (body: CreateExampleRequest) =>
    apiClient
      .post<void>(`${BO}/examples`, body)
      .then((r) => r.data),

  // ─── Examples — soft-delete  (Teacher / SuperAdmin — DELETE /api-bo/playground/examples/{id})
  deleteExample: (exampleId: string) =>
    apiClient
      .delete<void>(`${BO}/examples/${exampleId}`)
      .then((r) => r.data),

  // ─── Examples — full update  (Teacher / SuperAdmin — PUT /api-bo/playground/examples/{id})
  updateExample: (exampleId: string, body: UpdateExampleRequest) =>
    apiClient
      .put<void>(`${BO}/examples/${exampleId}`, body)
      .then((r) => r.data),

  // ─── Examples — save after testing  (Teacher / SuperAdmin — PATCH /api-bo/playground/examples/{id}/save)
  // Send only { code }. The API executes it, captures stdout, and stores it as ExpectedOutput.
  // Returns 200 with { code, expectedOutput, output? } so the frontend can display the captured result.
  saveExample: (exampleId: string, body: SaveExampleRequest) =>
    apiClient
      .patch<SaveExampleResponse>(`${BO}/examples/${exampleId}/save`, body)
      .then((r) => r.data),

  // ─── Snippets  (personal scratch-pad, Student) ───────────────────────────────
  getSnippets: () =>
    apiClient.get<ApiResponse<CodeSnippet[]>>(`${PUB}/snippets`).then((r) => r.data),

  saveSnippet: (body: SaveSnippetRequest) =>
    apiClient.post<ApiResponse<CodeSnippet>>(`${PUB}/snippets`, body).then((r) => r.data),

  deleteSnippet: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`${PUB}/snippets/${id}`).then((r) => r.data),
};
