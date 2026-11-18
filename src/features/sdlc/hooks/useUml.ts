import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useFeatures } from "@/hooks/useFeatures";
import toast from "react-hot-toast";
import { umlApi } from "@/api";
import type {
  UmlDiagram,
  CreateUmlDiagramRequest,
  UpdateUmlDiagramRequest,
  SetVisibilityRequest,
} from "@/types";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const umlKeys = {
  all:    ["uml", "diagrams"] as const,
  detail: (id: string) => ["uml", "diagrams", id] as const,
};

// ─── Response normalisers ─────────────────────────────────────────────────────

function normalizeDiagrams(raw: unknown): UmlDiagram[] {
  if (Array.isArray(raw)) return raw as UmlDiagram[];
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    for (const key of ["data", "items", "diagrams", "results"]) {
      if (Array.isArray(r[key])) return r[key] as UmlDiagram[];
    }
  }
  return [];
}

function normalizeDiagram(raw: unknown): UmlDiagram {
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    if (r.data && typeof r.data === "object" && "id" in (r.data as object)) {
      return r.data as UmlDiagram;
    }
    if ("id" in r) return r as unknown as UmlDiagram;
  }
  return raw as UmlDiagram;
}

// ─── Queries ──────────────────────────────────────────────────────────────────

/** Fetch all saved diagrams for the current user */
export function useUmlDiagrams() {
  const { canFetch } = useFeatures();
  return useQuery({
    queryKey: umlKeys.all,
    queryFn:  () => umlApi.getAll(),
    select:   normalizeDiagrams,
    staleTime: 2 * 60 * 1000,
    // Pages that span features (dashboards, the library) must not ask for one that is off.
    enabled:  canFetch("Uml"),
  });
}

/** Fetch a single diagram (includes full PlantUML content) */
export function useUmlDiagram(id: string | null) {
  return useQuery({
    queryKey: umlKeys.detail(id ?? ""),
    queryFn:  () => umlApi.getById(id!),
    select:   normalizeDiagram,
    enabled:  !!id,
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

/**
 * POST /api/uml/diagrams — returns the new diagram's UUID.
 * After creation, invalidate the list and return the ID so the
 * caller can navigate to the new diagram.
 */
export function useCreateUmlDiagram() {
  const qc = useQueryClient();
  return useMutation<string, Error, CreateUmlDiagramRequest>({
    mutationFn: (body) => umlApi.create(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: umlKeys.all });
      toast.success("Diagram created.");
    },
    onError: () => toast.error("Failed to create diagram."),
  });
}

/** PUT /api/uml/diagrams/{id} — save title + content changes */
export function useUpdateUmlDiagram() {
  const qc = useQueryClient();
  return useMutation<unknown, Error, { id: string; body: UpdateUmlDiagramRequest }>({
    mutationFn: ({ id, body }) => umlApi.update(id, body),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: umlKeys.all });
      qc.invalidateQueries({ queryKey: umlKeys.detail(id) });
      toast.success("Diagram saved.");
    },
    onError: () => toast.error("Failed to save diagram."),
  });
}

/** DELETE /api/uml/diagrams/{id} */
export function useDeleteUmlDiagram() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => umlApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: umlKeys.all });
      toast.success("Diagram deleted.");
    },
    onError: () => toast.error("Failed to delete diagram."),
  });
}

/** PATCH /api/uml/diagrams/{id}/visibility — teacher-only publish toggle */
export function useSetUmlVisibility(id: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, SetVisibilityRequest>({
    mutationFn: (body) => umlApi.setVisibility(id, body),
    onSuccess: (_, { isPublished }) => {
      qc.invalidateQueries({ queryKey: umlKeys.all });
      qc.invalidateQueries({ queryKey: umlKeys.detail(id) });
      toast.success(isPublished ? "Diagram published." : "Diagram unpublished.");
    },
    onError: () => toast.error("Failed to update visibility."),
  });
}
