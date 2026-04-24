// ─── SRS Builder ─────────────────────────────────────────────────────────────

export interface SrsDocument {
  id: string;
  userId: string;
  classId?: string;
  title: string;
  introduction: SrsSection;
  overallDescription: SrsSection;
  specificRequirements: SrsRequirementsSection;
  createdAt: string;
  updatedAt: string;
}

export interface SrsSection {
  purpose?: string;
  scope?: string;
  definitions?: string;
  overview?: string;
}

export interface SrsRequirementsSection {
  functional: SrsRequirement[];
  nonFunctional: SrsRequirement[];
}

export interface SrsRequirement {
  id: string;
  identifier: string; // e.g. FR-001
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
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
