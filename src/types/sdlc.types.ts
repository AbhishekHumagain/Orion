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

export type UmlDiagramType =
  | "class"
  | "use-case"
  | "sequence"
  | "activity"
  | "component";

export interface UmlDiagram {
  id: string;
  userId: string;
  classId?: string;
  title: string;
  type: UmlDiagramType;
  content: string; // Mermaid/PlantUML source
  createdAt: string;
  updatedAt: string;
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
