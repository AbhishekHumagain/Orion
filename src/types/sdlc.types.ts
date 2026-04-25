// ─── SRS Builder ─────────────────────────────────────────────────────────────

export type SrsStatus       = "Draft" | "InReview" | "Approved" | "Archived";
export type SrsMethodology  =
  | "Waterfall" | "Agile" | "Scrum" | "Kanban"
  | "RUP" | "Spiral" | "Lean" | "Custom";

/** A section within an SRS document.  Content is stored as Markdown text. */
export interface SrsSection {
  id:           string;
  title:        string;
  content:      string;      // Markdown
  sectionKey?:  string;      // machine-readable key (e.g. "introduction")
  orderIndex:   number;
  isRequired?:  boolean;
}

/** Full document returned by GET /api/srs/documents/{id} */
export interface SrsDocument {
  id:           string;
  title:        string;
  description?: string;
  methodology?: SrsMethodology;
  status?:      SrsStatus;
  version?:     string;
  sections:     SrsSection[];
  createdAt?:   string;
  updatedAt?:   string;
}

/** Summary returned by GET /api/srs/documents (no sections) */
export interface SrsDocumentSummary {
  id:           string;
  title:        string;
  description?: string;
  methodology?: SrsMethodology;
  status?:      SrsStatus;
  version?:     string;
  createdAt?:   string;
  updatedAt?:   string;
}

/** POST /api/srs/documents — returns 201 with new UUID */
export interface CreateSrsDocumentRequest {
  title:        string;
  description?: string;
  methodology:  SrsMethodology;
  templateId?:  string;
  version?:     string;
}

/** PUT /api/srs/documents/{id} */
export interface UpdateSrsDocumentRequest {
  title?:       string;
  description?: string;
  status?:      SrsStatus;
  version?:     string;
}

/** POST /api/srs/documents/{documentId}/sections — returns 201 with new UUID */
export interface AddSrsSectionRequest {
  title:        string;
  content:      string;
  sectionKey?:  string;
  orderIndex:   number;
  isRequired?:  boolean;
}

/** PUT /api/srs/documents/{documentId}/sections/{sectionId} */
export interface UpdateSrsSectionRequest {
  title?:       string;
  content?:     string;
  sectionKey?:  string;
  orderIndex?:  number;
}

/** PUT /api/srs/documents/{documentId}/sections/reorder */
export interface ReorderSectionsRequest {
  sections: { sectionId: string; newOrderIndex: number }[];
}

// ─── SRS Templates ────────────────────────────────────────────────────────────

export interface SrsTemplateSectionDef {
  title:        string;
  content:      string;   // sample Markdown
  sectionKey:   string;
  orderIndex:   number;
  isRequired:   boolean;
}

export interface SrsTemplate {
  id:           string;
  title:        string;
  description?: string;
  methodology?: SrsMethodology;
  sections:     SrsTemplateSectionDef[];
}

// ─── UML Editor ──────────────────────────────────────────────────────────────

/** Diagram type string stored in the backend — free-form per Swagger */
export type UmlDiagramType =
  | "class"
  | "sequence"
  | "usecase"
  | "activity"
  | "component";

export interface UmlDiagram {
  id: string;
  title: string;
  description?: string;
  content: string;        // PlantUML source text
  diagramType?: string;   // Optional tag stored alongside the diagram
  createdAt?: string;
  updatedAt?: string;
}

/** POST /api/uml/diagrams — returns 201 with the new UUID string */
export interface CreateUmlDiagramRequest {
  title:        string;
  description?: string;
  content:      string;
  diagramType?: string;
}

/** PUT /api/uml/diagrams/{id} */
export interface UpdateUmlDiagramRequest {
  title?:       string;
  description?: string;
  content?:     string;
  diagramType?: string;
}

// ─── WBS Planner ─────────────────────────────────────────────────────────────

export interface WbsProject {
  id: string;
  userId: string;
  classId?: string;
  title: string;
  nodes: WbsNode[];
  createdAt: string;
  updatedAt: string;
}

export interface WbsNode {
  id: string;
  parentId: string | null;
  label: string;
  description?: string;
  responsible?: string;
  estimatedHours?: number;
  order: number;
}
