import { apiClient } from "./client";
import type {
  ApiResponse,
  ExecuteCodeRequest,
  ExecuteCodeResponse,
  CodeSnippet,
  SaveSnippetRequest,
} from "@/types";

const BASE = "/playground";

export const playgroundApi = {
  execute: (body: ExecuteCodeRequest) =>
    apiClient.post<ApiResponse<ExecuteCodeResponse>>(`${BASE}/execute`, body).then((r) => r.data),

  getSnippets: () =>
    apiClient.get<ApiResponse<CodeSnippet[]>>(`${BASE}/snippets`).then((r) => r.data),

  saveSnippet: (body: SaveSnippetRequest) =>
    apiClient.post<ApiResponse<CodeSnippet>>(`${BASE}/snippets`, body).then((r) => r.data),

  deleteSnippet: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`${BASE}/snippets/${id}`).then((r) => r.data),
};
