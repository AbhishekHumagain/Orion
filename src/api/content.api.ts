import { apiClient } from "./client";
import type {
  ApiResponse,
  PaginatedResponse,
  Content,
  LessonContent,
  QuizContent,
  StudentProgress,
  ContentTopic,
  PaginationParams,
} from "@/types";

const BASE = "/content";

export interface ContentFilters extends PaginationParams {
  topic?: ContentTopic;
  weekNumber?: number;
  classId?: string;
}

export const contentApi = {
  getAll: (params?: ContentFilters) =>
    apiClient.get<ApiResponse<PaginatedResponse<Content>>>(`${BASE}`, { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<LessonContent | QuizContent>>(`${BASE}/${id}`).then((r) => r.data),

  getProgress: (contentId: string) =>
    apiClient.get<ApiResponse<StudentProgress>>(`${BASE}/${contentId}/progress`).then((r) => r.data),

  markComplete: (contentId: string) =>
    apiClient.post<ApiResponse<StudentProgress>>(`${BASE}/${contentId}/complete`).then((r) => r.data),

  submitQuiz: (contentId: string, answers: Record<string, string>) =>
    apiClient.post<ApiResponse<StudentProgress>>(`${BASE}/${contentId}/quiz/submit`, { answers }).then((r) => r.data),

  create: (body: Partial<LessonContent | QuizContent>) =>
    apiClient.post<ApiResponse<Content>>(`${BASE}`, body).then((r) => r.data),

  update: (id: string, body: Partial<LessonContent | QuizContent>) =>
    apiClient.put<ApiResponse<Content>>(`${BASE}/${id}`, body).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`${BASE}/${id}`).then((r) => r.data),
};
