import { apiClient } from "./client";
import type { ApiResponse, SrsDocument, UmlDiagram, WbsProject } from "@/types";

// ─── SRS ─────────────────────────────────────────────────────────────────────

export const srsApi = {
  getAll: () =>
    apiClient.get<ApiResponse<SrsDocument[]>>("/srs").then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<SrsDocument>>(`/srs/${id}`).then((r) => r.data),

  create: (body: Partial<SrsDocument>) =>
    apiClient.post<ApiResponse<SrsDocument>>("/srs", body).then((r) => r.data),

  update: (id: string, body: Partial<SrsDocument>) =>
    apiClient.put<ApiResponse<SrsDocument>>(`/srs/${id}`, body).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`/srs/${id}`).then((r) => r.data),
};

// ─── UML ─────────────────────────────────────────────────────────────────────

export const umlApi = {
  getAll: () =>
    apiClient.get<ApiResponse<UmlDiagram[]>>("/uml").then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<UmlDiagram>>(`/uml/${id}`).then((r) => r.data),

  create: (body: Partial<UmlDiagram>) =>
    apiClient.post<ApiResponse<UmlDiagram>>("/uml", body).then((r) => r.data),

  update: (id: string, body: Partial<UmlDiagram>) =>
    apiClient.put<ApiResponse<UmlDiagram>>(`/uml/${id}`, body).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`/uml/${id}`).then((r) => r.data),
};

// ─── WBS ─────────────────────────────────────────────────────────────────────

export const wbsApi = {
  getAll: () =>
    apiClient.get<ApiResponse<WbsProject[]>>("/wbs").then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<WbsProject>>(`/wbs/${id}`).then((r) => r.data),

  create: (body: Partial<WbsProject>) =>
    apiClient.post<ApiResponse<WbsProject>>("/wbs", body).then((r) => r.data),

  update: (id: string, body: Partial<WbsProject>) =>
    apiClient.put<ApiResponse<WbsProject>>(`/wbs/${id}`, body).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`/wbs/${id}`).then((r) => r.data),
};
