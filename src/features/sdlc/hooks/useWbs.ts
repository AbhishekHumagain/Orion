import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useFeatures } from "@/hooks/useFeatures";
import toast from "react-hot-toast";
import { wbsApi } from "@/api";
import type {
  WbsDocument,
  WbsDocumentSummary,
  WbsTemplateSummary,
  CreateWbsDocumentRequest,
  UpdateWbsDocumentRequest,
  AddWbsNodeRequest,
  UpdateWbsNodeRequest,
  MoveWbsNodeRequest,
  UpdateWbsNodePositionsRequest,
  SetVisibilityRequest,
} from "@/types";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const wbsKeys = {
  all:       ["wbs", "documents"]                   as const,
  detail:    (id: string) => ["wbs", "documents", id] as const,
  templates: ["wbs", "templates"]                   as const,
  template:  (id: string) => ["wbs", "templates", id] as const,
};

// ─── Response normalisers ─────────────────────────────────────────────────────

function normaliseList(raw: unknown): WbsDocumentSummary[] {
  if (Array.isArray(raw)) return raw as WbsDocumentSummary[];
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    for (const k of ["data", "items", "documents", "results"]) {
      if (Array.isArray(r[k])) return r[k] as WbsDocumentSummary[];
    }
  }
  return [];
}

function normaliseDocument(raw: unknown): WbsDocument {
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    if (r.data && typeof r.data === "object" && "id" in (r.data as object))
      return r.data as WbsDocument;
    if ("id" in r) return r as unknown as WbsDocument;
  }
  return raw as WbsDocument;
}

function normaliseTemplates(raw: unknown): WbsTemplateSummary[] {
  if (Array.isArray(raw)) return raw as WbsTemplateSummary[];
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    for (const k of ["data", "items", "templates"]) {
      if (Array.isArray(r[k])) return r[k] as WbsTemplateSummary[];
    }
  }
  return [];
}

/** Extract a UUID string from any envelope shape */
function normaliseId(raw: unknown): string {
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    for (const k of ["id", "data", "nodeId", "documentId", "result"]) {
      if (typeof r[k] === "string") return r[k] as string;
      if (r[k] && typeof r[k] === "object") {
        const inner = (r[k] as Record<string, unknown>).id;
        if (typeof inner === "string") return inner;
      }
    }
  }
  return String(raw);
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useWbsDocuments() {
  const { canFetch } = useFeatures();
  return useQuery({
    queryKey:  wbsKeys.all,
    queryFn:   () => wbsApi.getAll(),
    select:    normaliseList,
    staleTime: 2 * 60 * 1000,
    // Pages that span features (dashboards, the library) must not ask for one that is off.
    enabled:   canFetch("Wbs"),
  });
}

export function useWbsDocument(id: string | null) {
  return useQuery({
    queryKey: wbsKeys.detail(id ?? ""),
    queryFn:  () => wbsApi.getById(id!),
    select:   normaliseDocument,
    enabled:  !!id,
  });
}

export function useWbsTemplates() {
  return useQuery({
    queryKey:  wbsKeys.templates,
    queryFn:   () => wbsApi.getTemplates(),
    select:    normaliseTemplates,
    staleTime: 10 * 60 * 1000,
  });
}

// ─── Document mutations ───────────────────────────────────────────────────────

export function useCreateWbsDocument() {
  const qc = useQueryClient();
  return useMutation<string, Error, CreateWbsDocumentRequest>({
    mutationFn: (body) => wbsApi.create(body).then(normaliseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: wbsKeys.all });
      toast.success("WBS document created.");
    },
    onError: () => toast.error("Failed to create document."),
  });
}

export function useUpdateWbsDocument(id: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, UpdateWbsDocumentRequest>({
    mutationFn: (body) => wbsApi.update(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: wbsKeys.all });
      qc.invalidateQueries({ queryKey: wbsKeys.detail(id) });
    },
    onError: () => toast.error("Failed to save document."),
  });
}

export function useDeleteWbsDocument() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => wbsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: wbsKeys.all });
      toast.success("Document deleted.");
    },
    onError: () => toast.error("Failed to delete document."),
  });
}

// ─── Node mutations ───────────────────────────────────────────────────────────

export function useAddWbsNode(documentId: string) {
  const qc = useQueryClient();
  return useMutation<string, Error, AddWbsNodeRequest>({
    mutationFn: (body) => wbsApi.addNode(documentId, body).then(normaliseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: wbsKeys.detail(documentId) });
    },
    onError: () => toast.error("Failed to add node."),
  });
}

export function useUpdateWbsNode(documentId: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, { nodeId: string; body: UpdateWbsNodeRequest }>({
    mutationFn: ({ nodeId, body }) => wbsApi.updateNode(documentId, nodeId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: wbsKeys.detail(documentId) });
    },
    onError: () => toast.error("Failed to update node."),
  });
}

export function useDeleteWbsNode(documentId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (nodeId) => wbsApi.deleteNode(documentId, nodeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: wbsKeys.detail(documentId) });
      toast.success("Node deleted.");
    },
    onError: () => toast.error("Failed to delete node."),
  });
}

export function useMoveWbsNode(documentId: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, { nodeId: string; body: MoveWbsNodeRequest }>({
    mutationFn: ({ nodeId, body }) => wbsApi.moveNode(documentId, nodeId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: wbsKeys.detail(documentId) });
    },
    onError: () => toast.error("Failed to move node."),
  });
}

export function useUpdateWbsNodePositions(documentId: string) {
  // Fire-and-forget — no query invalidation to avoid disrupting the canvas
  return useMutation<unknown, Error, UpdateWbsNodePositionsRequest>({
    mutationFn: (body) => wbsApi.updatePositions(documentId, body),
  });
}

/** PATCH /api/wbs/documents/{id}/visibility — teacher-only publish toggle */
export function useSetWbsVisibility(id: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, SetVisibilityRequest>({
    mutationFn: (body) => wbsApi.setVisibility(id, body),
    onSuccess: (_, { isPublished }) => {
      qc.invalidateQueries({ queryKey: wbsKeys.all });
      qc.invalidateQueries({ queryKey: wbsKeys.detail(id) });
      toast.success(isPublished ? "Document published." : "Document unpublished.");
    },
    onError: () => toast.error("Failed to update visibility."),
  });
}
