import { apiClient } from "./client";
import type {
  ApiResponse,
  SrsDocument,
  CreateUmlDiagramRequest,
  UpdateUmlDiagramRequest,
  WbsProject,
} from "@/types";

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
// All routes live under /api/uml/  (apiClient baseURL = BASE_URL/api)

export const umlApi = {
  // ── CRUD ──────────────────────────────────────────────────────────────────

  /** GET /api/uml/diagrams — returns an array of diagram summaries (no content field) */
  getAll: () =>
    apiClient.get<unknown>("/uml/diagrams").then((r) => r.data),

  /** GET /api/uml/diagrams/{id} — full diagram including PlantUML content */
  getById: (id: string) =>
    apiClient.get<unknown>(`/uml/diagrams/${id}`).then((r) => r.data),

  /** POST /api/uml/diagrams — returns 201 with the new diagram UUID as a string */
  create: (body: CreateUmlDiagramRequest) =>
    apiClient.post<string>("/uml/diagrams", body).then((r) => r.data),

  /** PUT /api/uml/diagrams/{id} — full update; returns 200 */
  update: (id: string, body: UpdateUmlDiagramRequest) =>
    apiClient.put<unknown>(`/uml/diagrams/${id}`, body).then((r) => r.data),

  /** DELETE /api/uml/diagrams/{id} — soft-delete; returns 204 */
  delete: (id: string) =>
    apiClient.delete<void>(`/uml/diagrams/${id}`).then((r) => r.data),

  // ── Render ────────────────────────────────────────────────────────────────

  /**
   * GET /api/uml/diagrams/{id}/render
   * Renders the stored diagram to SVG on demand.
   * Response Content-Type: image/svg+xml
   */
  renderById: (id: string) =>
    apiClient
      .get<string>(`/uml/diagrams/${id}/render`, { responseType: "text" as const })
      .then((r) => r.data),

  /**
   * POST /api/uml/render
   * Live-renders arbitrary PlantUML text to SVG without saving.
   * Use for the editor preview pane.
   * Response Content-Type: image/svg+xml
   */
  renderLive: (content: string) =>
    apiClient
      .post<string>("/uml/render", { content }, { responseType: "text" as const })
      .then((r) => r.data),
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
