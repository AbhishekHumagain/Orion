import { apiClient, API_ORIGIN } from "./client";
import type {
  ApiResponse,
  ExecuteCodeRequest,
  ExecuteCodeResponse,
  CodeSnippet,
  SaveSnippetRequest,
  PlaygroundCategory,
  PlaygroundLesson,
  PlaygroundLessonDetail,
  PlaygroundAnalytics,
  CreateLessonRequest,
  UpdateLessonRequest,
  ContentBlockRequest,
  ChallengeRequest,
  QuizQuestionRequest,
  ChallengeRunResult,
  QuizAnswerResult,
  WalkthroughStep,
  LessonStep,
  LessonProgressResponse,
  CreateExampleRequest,
  UpdateExampleRequest,
  SaveExampleRequest,
  SaveExampleResponse,
} from "@/types";

// Public routes live under /api/playground  (apiClient baseURL = BASE_URL/api)
const PUB = "/playground";

// Admin routes live under /api-bo/playground — use the full backend URL so
// requests go directly to the API server, consistent with all other apiClient calls.
const BO = `${API_ORIGIN}/api-bo/playground`;

export const playgroundApi = {
  // ─── Execute  (Student + Teacher — POST /api/playground/execute) ─────────────
  execute: (body: ExecuteCodeRequest) =>
    apiClient
      .post<ExecuteCodeResponse>(`${PUB}/execute`, body)
      .then((r) => r.data),

  // ─── Lessons — read  (Student + Teacher) ─────────────────────────────────────
  // Leaving the category out returns every subject's lessons in one request.
  getLessons: (category?: PlaygroundCategory) =>
    apiClient
      .get<PlaygroundLesson[]>(`${PUB}/lessons`, { params: { category } })
      .then((r) => r.data),

  getLesson: (lessonId: string) =>
    apiClient
      .get<PlaygroundLessonDetail>(`${PUB}/lessons/${lessonId}`)
      .then((r) => r.data),

  // ─── Try It / Quiz  (Student + Teacher) ─────────────────────────────────────
  runChallengeTests: (challengeId: string, code: string) =>
    apiClient
      .post<ChallengeRunResult>(`${PUB}/challenges/${challengeId}/run`, { code }, { timeout: 60_000 })
      .then((r) => r.data),

  getChallengeSolution: (challengeId: string) =>
    apiClient
      .get<{ challengeId: string; solutionCode: string }>(`${PUB}/challenges/${challengeId}/solution`)
      .then((r) => r.data),

  answerQuizQuestion: (questionId: string, selectedOptionIndex: number) =>
    apiClient
      .post<QuizAnswerResult>(`${PUB}/quiz/${questionId}/answer`, { selectedOptionIndex })
      .then((r) => r.data),

  // ─── Progress (saved per user on the server) ────────────────────────────────
  getProgress: (category?: PlaygroundCategory) =>
    apiClient
      .get<LessonProgressResponse[]>(`${PUB}/progress`, { params: { category } })
      .then((r) => r.data),

  markStepVisited: (lessonId: string, step: LessonStep) =>
    apiClient.post<void>(`${PUB}/progress/${lessonId}/steps/${step}`).then((r) => r.data),

  resetQuiz: (lessonId: string) =>
    apiClient.delete<void>(`${PUB}/progress/${lessonId}/quiz`).then((r) => r.data),

  // ─── Lessons — teacher view (includes drafts, solutions and quiz answers) ───
  getLessonsForEdit: (category?: PlaygroundCategory) =>
    apiClient
      .get<PlaygroundLesson[]>(`${BO}/lessons`, { params: { category } })
      .then((r) => r.data),

  getLessonForEdit: (lessonId: string) =>
    apiClient
      .get<PlaygroundLessonDetail>(`${BO}/lessons/${lessonId}`)
      .then((r) => r.data),

  // ─── Analytics — how students are progressing (Teacher / SuperAdmin) ────────
  getAnalytics: () =>
    apiClient.get<PlaygroundAnalytics>(`${BO}/analytics`).then((r) => r.data),

  // ─── Lessons — create  (Teacher / SuperAdmin — POST /api-bo/playground/lessons)
  createLesson: (body: CreateLessonRequest) =>
    apiClient
      .post<{ id: string }>(`${BO}/lessons`, body)
      .then((r) => r.data),

  updateLesson: (lessonId: string, body: UpdateLessonRequest) =>
    apiClient.put<void>(`${BO}/lessons/${lessonId}`, body).then((r) => r.data),

  deleteLesson: (lessonId: string) =>
    apiClient.delete<void>(`${BO}/lessons/${lessonId}`).then((r) => r.data),

  publishLesson: (lessonId: string, isPublished: boolean) =>
    apiClient.patch<void>(`${BO}/lessons/${lessonId}/publish`, { isPublished }).then((r) => r.data),

  // ─── Content blocks  (Teacher / SuperAdmin) ─────────────────────────────────
  createBlock: (lessonId: string, body: ContentBlockRequest) =>
    apiClient.post<{ id: string }>(`${BO}/blocks`, { lessonId, ...body }).then((r) => r.data),

  updateBlock: (blockId: string, body: ContentBlockRequest) =>
    apiClient.put<void>(`${BO}/blocks/${blockId}`, body).then((r) => r.data),

  deleteBlock: (blockId: string) =>
    apiClient.delete<void>(`${BO}/blocks/${blockId}`).then((r) => r.data),

  // ─── Walkthrough steps  (Teacher / SuperAdmin) ──────────────────────────────
  updateWalkthrough: (exampleId: string, steps: WalkthroughStep[]) =>
    apiClient.put<void>(`${BO}/examples/${exampleId}/walkthrough`, { steps }).then((r) => r.data),

  // ─── Challenges  (Teacher / SuperAdmin) ─────────────────────────────────────
  createChallenge: (lessonId: string, body: ChallengeRequest) =>
    apiClient.post<{ id: string }>(`${BO}/challenges`, { lessonId, ...body }).then((r) => r.data),

  updateChallenge: (challengeId: string, body: ChallengeRequest) =>
    apiClient.put<void>(`${BO}/challenges/${challengeId}`, body).then((r) => r.data),

  deleteChallenge: (challengeId: string) =>
    apiClient.delete<void>(`${BO}/challenges/${challengeId}`).then((r) => r.data),

  // ─── Quiz questions  (Teacher / SuperAdmin) ─────────────────────────────────
  createQuizQuestion: (lessonId: string, body: QuizQuestionRequest) =>
    apiClient.post<{ id: string }>(`${BO}/quiz`, { lessonId, ...body }).then((r) => r.data),

  updateQuizQuestion: (questionId: string, body: QuizQuestionRequest) =>
    apiClient.put<void>(`${BO}/quiz/${questionId}`, body).then((r) => r.data),

  deleteQuizQuestion: (questionId: string) =>
    apiClient.delete<void>(`${BO}/quiz/${questionId}`).then((r) => r.data),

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
