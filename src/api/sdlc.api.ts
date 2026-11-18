import { apiClient } from "./client";
import type {
  CreateUmlDiagramRequest,
  UpdateUmlDiagramRequest,
  CreateSrsDocumentRequest,
  UpdateSrsDocumentRequest,
  AddSrsSectionRequest,
  UpdateSrsSectionRequest,
  ReorderSectionsRequest,
  CreateWbsDocumentRequest,
  UpdateWbsDocumentRequest,
  AddWbsNodeRequest,
  UpdateWbsNodeRequest,
  MoveWbsNodeRequest,
  UpdateWbsNodePositionsRequest,
  SetVisibilityRequest,
} from "@/types";

// ─── SRS ──────────────────────────────────────────────────────────────────────
// All routes live under /api/srs/  (apiClient baseURL = BASE_URL/api)

export const srsApi = {
  // ── Documents ─────────────────────────────────────────────────────────────

  /** GET /api/srs/documents — summary list (no sections content) */
  getAll: () =>
    apiClient.get<unknown>("/srs/documents").then((r) => r.data),

  /** GET /api/srs/documents/{id} — full document with all sections */
  getById: (id: string) =>
    apiClient.get<unknown>(`/srs/documents/${id}`).then((r) => r.data),

  /** POST /api/srs/documents — returns 201 with new UUID string */
  create: (body: CreateSrsDocumentRequest) =>
    apiClient.post<string>("/srs/documents", body).then((r) => r.data),

  /** PUT /api/srs/documents/{id} — update metadata only */
  update: (id: string, body: UpdateSrsDocumentRequest) =>
    apiClient.put<unknown>(`/srs/documents/${id}`, body).then((r) => r.data),

  /** DELETE /api/srs/documents/{id} — soft-delete */
  delete: (id: string) =>
    apiClient.delete<void>(`/srs/documents/${id}`).then((r) => r.data),

  /** GET /api/srs/documents/{id}/export — returns text/markdown */
  exportMarkdown: (id: string) =>
    apiClient
      .get<string>(`/srs/documents/${id}/export`, { responseType: "text" as const })
      .then((r) => r.data),

  // ── Sections ──────────────────────────────────────────────────────────────

  /** POST /api/srs/documents/{documentId}/sections — returns 201 with new section UUID */
  addSection: (documentId: string, body: AddSrsSectionRequest) =>
    apiClient
      .post<string>(`/srs/documents/${documentId}/sections`, body)
      .then((r) => r.data),

  /** PUT /api/srs/documents/{documentId}/sections/{sectionId} */
  updateSection: (documentId: string, sectionId: string, body: UpdateSrsSectionRequest) =>
    apiClient
      .put<unknown>(`/srs/documents/${documentId}/sections/${sectionId}`, body)
      .then((r) => r.data),

  /** DELETE /api/srs/documents/{documentId}/sections/{sectionId} */
  deleteSection: (documentId: string, sectionId: string) =>
    apiClient
      .delete<void>(`/srs/documents/${documentId}/sections/${sectionId}`)
      .then((r) => r.data),

  /** PUT /api/srs/documents/{documentId}/sections/reorder */
  reorderSections: (documentId: string, body: ReorderSectionsRequest) =>
    apiClient
      .put<unknown>(`/srs/documents/${documentId}/sections/reorder`, body)
      .then((r) => r.data),

  /** PATCH /api/srs/documents/{id}/visibility — publish / un-publish */
  setVisibility: (id: string, body: SetVisibilityRequest) =>
    apiClient.patch<unknown>(`/srs/documents/${id}/visibility`, body).then((r) => r.data),

  // ── Templates ─────────────────────────────────────────────────────────────

  /** GET /api/srs/templates — list all active templates */
  getTemplates: () =>
    apiClient.get<unknown>("/srs/templates").then((r) => r.data),

  /** GET /api/srs/templates/{id} — template with section definitions */
  getTemplate: (id: string) =>
    apiClient.get<unknown>(`/srs/templates/${id}`).then((r) => r.data),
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

  /** PATCH /api/uml/diagrams/{id}/visibility — publish / un-publish */
  setVisibility: (id: string, body: SetVisibilityRequest) =>
    apiClient.patch<unknown>(`/uml/diagrams/${id}/visibility`, body).then((r) => r.data),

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
  renderLive: (content: string, signal?: AbortSignal) =>
    apiClient
      .post<string>("/uml/render", { content }, { responseType: "text" as const, signal })
      .then((r) => r.data),
};

// ─── WBS ─────────────────────────────────────────────────────────────────────
// All routes live under /api/wbs/  (apiClient baseURL = BASE_URL/api)

export const wbsApi = {
  // ── Documents ─────────────────────────────────────────────────────────────

  /** GET /api/wbs/documents — summary list (no nodes) */
  getAll: () =>
    apiClient.get<unknown>("/wbs/documents").then((r) => r.data),

  /** GET /api/wbs/documents/{id} — full document with nested node tree */
  getById: (id: string) =>
    apiClient.get<unknown>(`/wbs/documents/${id}`).then((r) => r.data),

  /** POST /api/wbs/documents — returns 201 with new UUID string */
  create: (body: CreateWbsDocumentRequest) =>
    apiClient.post<string>("/wbs/documents", body).then((r) => r.data),

  /** PUT /api/wbs/documents/{id} — update metadata only */
  update: (id: string, body: UpdateWbsDocumentRequest) =>
    apiClient.put<unknown>(`/wbs/documents/${id}`, body).then((r) => r.data),

  /** DELETE /api/wbs/documents/{id} — soft-delete */
  delete: (id: string) =>
    apiClient.delete<void>(`/wbs/documents/${id}`).then((r) => r.data),

  /** GET /api/wbs/documents/{id}/export — returns text/markdown */
  exportMarkdown: (id: string) =>
    apiClient
      .get<string>(`/wbs/documents/${id}/export`, { responseType: "text" as const })
      .then((r) => r.data),

  /** PATCH /api/wbs/documents/{id}/visibility — publish / un-publish */
  setVisibility: (id: string, body: SetVisibilityRequest) =>
    apiClient.patch<unknown>(`/wbs/documents/${id}/visibility`, body).then((r) => r.data),

  // ── Nodes ─────────────────────────────────────────────────────────────────

  /** POST /api/wbs/documents/{documentId}/nodes — returns 201 with new node UUID */
  addNode: (documentId: string, body: AddWbsNodeRequest) =>
    apiClient
      .post<string>(`/wbs/documents/${documentId}/nodes`, body)
      .then((r) => r.data),

  /** PUT /api/wbs/documents/{documentId}/nodes/{nodeId} */
  updateNode: (documentId: string, nodeId: string, body: UpdateWbsNodeRequest) =>
    apiClient
      .put<unknown>(`/wbs/documents/${documentId}/nodes/${nodeId}`, body)
      .then((r) => r.data),

  /** DELETE /api/wbs/documents/{documentId}/nodes/{nodeId} — cascades to children */
  deleteNode: (documentId: string, nodeId: string) =>
    apiClient
      .delete<void>(`/wbs/documents/${documentId}/nodes/${nodeId}`)
      .then((r) => r.data),

  /** PUT /api/wbs/documents/{documentId}/nodes/{nodeId}/move */
  moveNode: (documentId: string, nodeId: string, body: MoveWbsNodeRequest) =>
    apiClient
      .put<unknown>(`/wbs/documents/${documentId}/nodes/${nodeId}/move`, body)
      .then((r) => r.data),

  /** PUT /api/wbs/documents/{documentId}/nodes/positions — batch update canvas positions */
  updatePositions: (documentId: string, body: UpdateWbsNodePositionsRequest) =>
    apiClient
      .put<unknown>(`/wbs/documents/${documentId}/nodes/positions`, body)
      .then((r) => r.data),

  // ── Templates ─────────────────────────────────────────────────────────────

  /** GET /api/wbs/templates — list all active templates */
  getTemplates: () =>
    apiClient.get<unknown>("/wbs/templates").then((r) => r.data),

  /** GET /api/wbs/templates/{id} — template with full node tree */
  getTemplate: (id: string) =>
    apiClient.get<unknown>(`/wbs/templates/${id}`).then((r) => r.data),
};
