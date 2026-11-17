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
  id:                string;
  title:             string;
  description?:      string;
  methodology?:      SrsMethodology;
  status?:           SrsStatus;
  version?:          string;
  sections:          SrsSection[];
  /** Who created it — the only user allowed to change, publish or delete it. */
  ownerId?:          string;
  isPublished?:      boolean;
  isTeacherContent?: boolean;
  createdAt?:        string;
  updatedAt?:        string;
}

/** Summary returned by GET /api/srs/documents (no sections) */
export interface SrsDocumentSummary {
  id:                string;
  title:             string;
  description?:      string;
  methodology?:      SrsMethodology;
  status?:           SrsStatus;
  version?:          string;
  /** Who created it — the only user allowed to change, publish or delete it. */
  ownerId?:          string;
  isPublished?:      boolean;
  isTeacherContent?: boolean;
  createdAt?:        string;
  updatedAt?:        string;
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
  id:                string;
  title:             string;
  description?:      string;
  content:           string;        // PlantUML source text
  diagramType?:      string;
  /** Who created it — the only user allowed to change, publish or delete it. */
  ownerId?:          string;
  isPublished?:      boolean;
  isTeacherContent?: boolean;
  createdAt?:        string;
  updatedAt?:        string;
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

export type WbsNodeType =
  | "Project" | "Phase" | "Deliverable"
  | "WorkPackage" | "Milestone" | "Summary";

export type WbsNodeStatus =
  | "NotStarted" | "InProgress" | "Completed" | "Blocked" | "OnHold";

export type WbsDocumentStatus = "Draft" | "InReview" | "Approved" | "Archived";

/** One node in the WBS tree — children are nested recursively by the API */
export interface WbsNode {
  id:            string;
  parentNodeId:  string | null;
  title:         string;
  description?:  string;
  nodeType:      WbsNodeType;
  status?:       WbsNodeStatus;
  wbsCode?:      string;
  orderIndex:    number;
  color?:        string;
  durationDays?: number;
  assignedTo?:   string;
  positionX?:    number | null;
  positionY?:    number | null;
  level?:        number;
  children?:     WbsNode[];
}

/** Full document with nested node tree */
export interface WbsDocument {
  id:                string;
  title:             string;
  description?:      string;
  methodology?:      SrsMethodology;
  status?:           WbsDocumentStatus;
  version?:          string;
  nodes:             WbsNode[];
  /** Who created it — the only user allowed to change, publish or delete it. */
  ownerId?:          string;
  isPublished?:      boolean;
  isTeacherContent?: boolean;
  createdAt?:        string;
  updatedAt?:        string;
}

/** Summary without nodes */
export interface WbsDocumentSummary {
  id:                string;
  title:             string;
  description?:      string;
  methodology?:      SrsMethodology;
  status?:           WbsDocumentStatus;
  version?:          string;
  /** Who created it — the only user allowed to change, publish or delete it. */
  ownerId?:          string;
  isPublished?:      boolean;
  isTeacherContent?: boolean;
  createdAt?:        string;
  updatedAt?:        string;
}

/** WBS template (node count preview) */
export interface WbsTemplateSummary {
  id:           string;
  title:        string;
  description?: string;
  methodology?: SrsMethodology;
  nodeCount?:   number;
}

// ── WBS Request types ─────────────────────────────────────────────────────────

export interface CreateWbsDocumentRequest {
  title:        string;
  description?: string;
  methodology:  SrsMethodology;
  templateId?:  string;
  version?:     string;
}

export interface UpdateWbsDocumentRequest {
  title?:       string;
  description?: string;
  status?:      WbsDocumentStatus;
  version?:     string;
}

export interface AddWbsNodeRequest {
  parentNodeId?: string | null;
  title:         string;
  description?:  string;
  nodeType:      WbsNodeType;
  wbsCode?:      string;
  orderIndex:    number;
  color?:        string;
  durationDays?: number;
  assignedTo?:   string;
}

export interface UpdateWbsNodeRequest {
  title?:        string;
  description?:  string;
  nodeType?:     WbsNodeType;
  status?:       WbsNodeStatus;
  wbsCode?:      string;
  orderIndex?:   number;
  color?:        string;
  durationDays?: number;
  assignedTo?:   string;
  positionX?:    number | null;
  positionY?:    number | null;
}

export interface MoveWbsNodeRequest {
  newParentId:    string | null;
  newOrderIndex:  number;
}

export interface UpdateWbsNodePositionsRequest {
  nodes: { nodeId: string; positionX: number; positionY: number }[];
}

// ─── Visibility / Publish ─────────────────────────────────────────────────────

/** PATCH /api/srs/documents/{id}/visibility
 *  PATCH /api/uml/diagrams/{id}/visibility
 *  PATCH /api/wbs/documents/{id}/visibility */
export interface SetVisibilityRequest {
  isPublished: boolean;
}
