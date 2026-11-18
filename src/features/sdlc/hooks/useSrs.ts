import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useFeatures } from "@/hooks/useFeatures";
import toast from "react-hot-toast";
import { srsApi } from "@/api";
import type {
  SrsDocument,
  SrsDocumentSummary,
  SrsTemplate,
  CreateSrsDocumentRequest,
  UpdateSrsDocumentRequest,
  AddSrsSectionRequest,
  UpdateSrsSectionRequest,
  ReorderSectionsRequest,
  SetVisibilityRequest,
} from "@/types";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const srsKeys = {
  all:       ["srs", "documents"]            as const,
  detail:    (id: string)  => ["srs", "documents", id]           as const,
  templates: ["srs", "templates"]            as const,
  template:  (id: string)  => ["srs", "templates", id]           as const,
};

// ─── Response normalisers ─────────────────────────────────────────────────────

function normalizeDocumentList(raw: unknown): SrsDocumentSummary[] {
  if (Array.isArray(raw)) return raw as SrsDocumentSummary[];
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    for (const k of ["data", "items", "documents", "results"]) {
      if (Array.isArray(r[k])) return r[k] as SrsDocumentSummary[];
    }
  }
  return [];
}

function normalizeDocument(raw: unknown): SrsDocument {
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    if (r.data && typeof r.data === "object" && "id" in (r.data as object))
      return r.data as SrsDocument;
    if ("id" in r) return r as unknown as SrsDocument;
  }
  return raw as SrsDocument;
}

function normalizeTemplates(raw: unknown): SrsTemplate[] {
  if (Array.isArray(raw)) return raw as SrsTemplate[];
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    for (const k of ["data", "items", "templates"]) {
      if (Array.isArray(r[k])) return r[k] as SrsTemplate[];
    }
  }
  return [];
}

function normalizeTemplate(raw: unknown): SrsTemplate {
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    if (r.data && typeof r.data === "object" && "id" in (r.data as object))
      return r.data as SrsTemplate;
    if ("id" in r) return r as unknown as SrsTemplate;
  }
  return raw as SrsTemplate;
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useSrsDocuments() {
  const { canFetch } = useFeatures();
  return useQuery({
    queryKey:  srsKeys.all,
    queryFn:   () => srsApi.getAll(),
    select:    normalizeDocumentList,
    staleTime: 2 * 60 * 1000,
    // Pages that span features (dashboards, the library) must not ask for one that is off.
    enabled:   canFetch("Srs"),
  });
}

export function useSrsDocument(id: string | null) {
  return useQuery({
    queryKey: srsKeys.detail(id ?? ""),
    queryFn:  () => srsApi.getById(id!),
    select:   normalizeDocument,
    enabled:  !!id,
  });
}

export function useSrsTemplates() {
  return useQuery({
    queryKey:  srsKeys.templates,
    queryFn:   () => srsApi.getTemplates(),
    select:    normalizeTemplates,
    staleTime: 10 * 60 * 1000, // templates rarely change
  });
}

export function useSrsTemplate(id: string | null) {
  return useQuery({
    queryKey: srsKeys.template(id ?? ""),
    queryFn:  () => srsApi.getTemplate(id!),
    select:   normalizeTemplate,
    enabled:  !!id,
  });
}

// ─── ID normaliser ────────────────────────────────────────────────────────────

/** Extract a UUID string from whatever shape the API returns. */
function normalizeId(raw: unknown): string {
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    // { id: "uuid" }  or  { data: "uuid" }  or  { data: { id: "uuid" } }
    for (const k of ["id", "data", "documentId", "result"]) {
      if (typeof r[k] === "string") return r[k] as string;
      if (r[k] && typeof r[k] === "object") {
        const inner = (r[k] as Record<string, unknown>).id;
        if (typeof inner === "string") return inner;
      }
    }
  }
  return String(raw);
}

// ─── Document mutations ───────────────────────────────────────────────────────

export function useCreateSrsDocument() {
  const qc = useQueryClient();
  return useMutation<string, Error, CreateSrsDocumentRequest>({
    mutationFn: (body) => srsApi.create(body).then(normalizeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: srsKeys.all });
      toast.success("Document created.");
    },
    onError: () => toast.error("Failed to create document."),
  });
}

export function useUpdateSrsDocument(id: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, UpdateSrsDocumentRequest>({
    mutationFn: (body) => srsApi.update(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: srsKeys.all });
      qc.invalidateQueries({ queryKey: srsKeys.detail(id) });
      toast.success("Document saved.");
    },
    onError: () => toast.error("Failed to save document."),
  });
}

export function useDeleteSrsDocument() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => srsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: srsKeys.all });
      toast.success("Document deleted.");
    },
    onError: () => toast.error("Failed to delete document."),
  });
}

// ─── Section mutations ────────────────────────────────────────────────────────

export function useAddSrsSection(documentId: string) {
  const qc = useQueryClient();
  return useMutation<string, Error, AddSrsSectionRequest>({
    mutationFn: (body) => srsApi.addSection(documentId, body).then(normalizeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: srsKeys.detail(documentId) });
    },
    onError: () => toast.error("Failed to add section."),
  });
}

export function useUpdateSrsSection(documentId: string) {
  const qc = useQueryClient();
  return useMutation<
    unknown,
    Error,
    { sectionId: string; body: UpdateSrsSectionRequest }
  >({
    mutationFn: ({ sectionId, body }) =>
      srsApi.updateSection(documentId, sectionId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: srsKeys.detail(documentId) });
    },
    onError: () => toast.error("Failed to update section."),
  });
}

export function useDeleteSrsSection(documentId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (sectionId) => srsApi.deleteSection(documentId, sectionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: srsKeys.detail(documentId) });
    },
    onError: () => toast.error("Failed to delete section."),
  });
}

export function useReorderSrsSections(documentId: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, ReorderSectionsRequest>({
    mutationFn: (body) => srsApi.reorderSections(documentId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: srsKeys.detail(documentId) });
    },
    onError: () => toast.error("Failed to reorder sections."),
  });
}

/** PATCH /api/srs/documents/{id}/visibility — teacher-only publish toggle */
export function useSetSrsVisibility(id: string) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, SetVisibilityRequest>({
    mutationFn: (body) => srsApi.setVisibility(id, body),
    onSuccess: (_, { isPublished }) => {
      qc.invalidateQueries({ queryKey: srsKeys.all });
      qc.invalidateQueries({ queryKey: srsKeys.detail(id) });
      toast.success(isPublished ? "Document published." : "Document unpublished.");
    },
    onError: () => toast.error("Failed to update visibility."),
  });
}
