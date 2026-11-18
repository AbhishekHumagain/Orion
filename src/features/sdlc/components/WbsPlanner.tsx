import "@xyflow/react/dist/style.css";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useAuthStore, useThemeStore } from "@/store";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node as RFNode,
  type Edge as RFEdge,
  type NodeProps,
  Handle,
  Position,
  Panel,
  BackgroundVariant,
  MarkerType,
} from "@xyflow/react";

import { Spinner }       from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cn } from "@/lib/utils";
import {
  useWbsDocuments,
  useWbsDocument,
  useWbsTemplates,
  useCreateWbsDocument,
  useUpdateWbsDocument,
  useDeleteWbsDocument,
  useAddWbsNode,
  useUpdateWbsNode,
  useDeleteWbsNode,
  useUpdateWbsNodePositions,
  useSetWbsVisibility,
} from "../hooks/useWbs";
import { useOpenDocFromUrl } from "../hooks/useOpenDocFromUrl";
import { useCanEdit } from "../hooks/useCanEdit";
import { ViewOnlyBadge } from "./ViewOnlyBadge";
import type {
  WbsNode,
  WbsDocumentSummary,
  WbsNodeType,
  WbsNodeStatus,
  WbsDocumentStatus,
  SrsMethodology,
} from "@/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const NODE_W   = 220;
const NODE_H   = 90;   // approximate — used for layout spacing
const H_GAP    = 60;
const V_GAP    = 90;

const METHODOLOGIES: SrsMethodology[] = [
  "Waterfall", "Agile", "Scrum", "Kanban", "RUP", "Spiral", "Lean", "Custom",
];

const NODE_TYPE_CFG: Record<WbsNodeType, { color: string; dark: string; label: string }> = {
  // `dark` is the same hue lifted for a dark card, where the light-mode ink would vanish.
  Project:     { color: "#0f172a", dark: "#e2e8f0", label: "Project"     },
  Phase:       { color: "#1d4ed8", dark: "#60a5fa", label: "Phase"       },
  Deliverable: { color: "#15803d", dark: "#4ade80", label: "Deliverable" },
  WorkPackage: { color: "#b45309", dark: "#fbbf24", label: "Work Pkg"    },
  Milestone:   { color: "#7c3aed", dark: "#a78bfa", label: "Milestone"   },
  Summary:     { color: "#475569", dark: "#94a3b8", label: "Summary"     },
};

const STATUS_CFG: Record<WbsNodeStatus, { bg: string; text: string; dot: string }> = {
  NotStarted: { bg: "#f1f5f9", text: "#475569", dot: "#94a3b8" },
  InProgress: { bg: "#dbeafe", text: "#1d4ed8", dot: "#3b82f6" },
  Completed:  { bg: "#dcfce7", text: "#15803d", dot: "#22c55e" },
  Blocked:    { bg: "#fee2e2", text: "#b91c1c", dot: "#ef4444" },
  OnHold:     { bg: "#fef9c3", text: "#a16207", dot: "#eab308" },
};

const DOC_STATUS_COLORS: Record<WbsDocumentStatus, string> = {
  Draft:    "bg-slate-100 text-slate-600",
  InReview: "bg-amber-100 text-amber-700",
  Approved: "bg-green-100 text-green-700",
  Archived: "bg-gray-100 text-gray-500",
};

const NODE_TYPES_LIST: WbsNodeType[] = [
  "Project", "Phase", "Deliverable", "WorkPackage", "Milestone", "Summary",
];

const NODE_STATUS_LIST: WbsNodeStatus[] = [
  "NotStarted", "InProgress", "Completed", "Blocked", "OnHold",
];

// ─── Layout algorithm ─────────────────────────────────────────────────────────

function computeAutoLayout(roots: WbsNode[]): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  let leafCount = 0;

  function process(node: WbsNode, depth: number): number {
    const children = node.children ?? [];
    let centerX: number;
    if (children.length === 0) {
      centerX = leafCount * (NODE_W + H_GAP) + NODE_W / 2;
      leafCount++;
    } else {
      const centers = children.map((c) => process(c, depth + 1));
      centerX = (centers[0] + centers[centers.length - 1]) / 2;
    }
    positions.set(node.id, { x: centerX - NODE_W / 2, y: depth * (NODE_H + V_GAP) });
    return centerX;
  }

  for (const root of roots) {
    process(root, 0);
  }
  return positions;
}

/** Recursively count every node in the tree (including nested children). */
function countAllNodes(nodes: WbsNode[]): number {
  return nodes.reduce((sum, n) => sum + 1 + countAllNodes(n.children ?? []), 0);
}

// ─── Tree → React Flow conversion ────────────────────────────────────────────

interface WbsNodeData {
  nodeId:        string;
  title:         string;
  nodeType:      WbsNodeType;
  status?:       WbsNodeStatus;
  wbsCode?:      string;
  description?:  string;
  assignedTo?:   string;
  durationDays?: number;
  color?:        string;
  parentNodeId:  string | null;
  onSelect:      (id: string) => void;
}

function buildFlowElements(
  treeNodes: WbsNode[],
  autoPos:   Map<string, { x: number; y: number }>,
  onSelect:  (id: string) => void,
): { nodes: RFNode[]; edges: RFEdge[] } {
  const rfNodes: RFNode[] = [];
  const rfEdges: RFEdge[] = [];

  function walk(node: WbsNode) {
    const pos =
      node.positionX != null && node.positionY != null
        ? { x: node.positionX, y: node.positionY }
        : autoPos.get(node.id) ?? { x: 0, y: 0 };

    rfNodes.push({
      id:       node.id,
      type:     "wbsNode",
      position: pos,
      data:     {
        nodeId:       node.id,
        title:        node.title,
        nodeType:     node.nodeType,
        status:       node.status,
        wbsCode:      node.wbsCode,
        description:  node.description,
        assignedTo:   node.assignedTo,
        durationDays: node.durationDays,
        color:        node.color,
        parentNodeId: node.parentNodeId,
        onSelect,
      } satisfies WbsNodeData,
    });

    if (node.parentNodeId) {
      rfEdges.push({
        id:           `e-${node.parentNodeId}-${node.id}`,
        source:       node.parentNodeId,
        target:       node.id,
        type:         "smoothstep",
        markerEnd:    { type: MarkerType.ArrowClosed, color: "#cbd5e1" },
        style:        { stroke: "#cbd5e1", strokeWidth: 2 },
      });
    }

    for (const child of node.children ?? []) walk(child);
  }

  for (const root of treeNodes) walk(root);
  return { nodes: rfNodes, edges: rfEdges };
}

// ─── Custom React Flow Node ───────────────────────────────────────────────────

function WbsNodeCard({ id, data, selected }: NodeProps) {
  const d = data as unknown as WbsNodeData;
  const typeCfg   = NODE_TYPE_CFG[d.nodeType] ?? NODE_TYPE_CFG.Summary;
  const statusCfg = d.status ? STATUS_CFG[d.status] : null;
  const isDark      = useThemeStore((s) => s.resolved === "dark");
  const borderColor = d.color ?? (isDark ? typeCfg.dark : typeCfg.color);

  return (
    <div
      onClick={() => d.onSelect(id)}
      className={cn(
        "bg-white rounded-xl shadow-sm cursor-pointer transition-all duration-150 select-none",
        selected
          ? "ring-2 ring-primary-500 shadow-lg"
          : "hover:shadow-md hover:ring-1 hover:ring-slate-300"
      )}
      style={{ width: NODE_W, borderLeft: `4px solid ${borderColor}` }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: borderColor }}
      />

      <div className="px-3.5 pt-2.5 pb-2">
        {/* Top row: WBS code · type · status */}
        <div className="flex items-center gap-1.5 flex-wrap mb-1.5 min-h-[18px]">
          {d.wbsCode && (
            <span className="text-[9px] font-mono font-bold text-slate-400 tracking-wider">
              {d.wbsCode}
            </span>
          )}
          <span
            className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
            style={{ background: borderColor + "1a", color: borderColor }}
          >
            {typeCfg.label}
          </span>
          {statusCfg && d.status && (
            <span
              className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full flex items-center gap-1"
              // On a dark card the pale chip would be the brightest thing on screen, so
              // the status colour is used as a tint instead.
              style={isDark
                ? { background: statusCfg.dot + "26", color: statusCfg.dot }
                : { background: statusCfg.bg, color: statusCfg.text }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full inline-block"
                style={{ background: statusCfg.dot }}
              />
              {d.status.replace(/([A-Z])/g, " $1").trim()}
            </span>
          )}
        </div>

        {/* Title */}
        <p
          className="text-[13px] font-bold leading-snug text-slate-800 line-clamp-2"
          style={{ wordBreak: "break-word" }}
        >
          {d.title}
        </p>

        {/* Meta */}
        {(d.assignedTo || d.durationDays) && (
          <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500">
            {d.assignedTo && (
              <span className="flex items-center gap-1 truncate max-w-[100px]">
                <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6m2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0m4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4m-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10s-3.516.68-4.168 1.332c-.678.678-.83 1.418-.832 1.664z"/>
                </svg>
                {d.assignedTo}
              </span>
            )}
            {d.durationDays && (
              <span className="flex items-center gap-1 flex-shrink-0">
                <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z"/>
                  <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0"/>
                </svg>
                {d.durationDays}d
              </span>
            )}
          </div>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: borderColor }}
      />
    </div>
  );
}

const NODE_TYPES = { wbsNode: WbsNodeCard };

// ─── Node Properties Panel ────────────────────────────────────────────────────

function NodePropertiesPanel({
  nodeId,
  documentId,
  nodes,
  onClose,
  onAddChild,
  canEdit,
}: {
  nodeId:     string;
  documentId: string;
  nodes:      WbsNode[];
  onClose:    () => void;
  onAddChild: (parentId: string) => void;
  /** False for a viewer who is not the author: the node's details are shown, not edited. */
  canEdit:    boolean;
}) {
  const { mutate: updateNode, isPending: isSaving }  = useUpdateWbsNode(documentId);
  const { mutate: deleteNode, isPending: isDeleting } = useDeleteWbsNode(documentId);

  const [confirmOpen, setConfirmOpen] = useState(false);

  // Find node in flattened tree
  function findNode(list: WbsNode[]): WbsNode | undefined {
    for (const n of list) {
      if (n.id === nodeId) return n;
      const found = findNode(n.children ?? []);
      if (found) return found;
    }
  }

  const node = useMemo(() => findNode(nodes), [nodeId, nodes]); // eslint-disable-line react-hooks/exhaustive-deps

  const [form, setForm] = useState({
    title:       "",
    description: "",
    nodeType:    "WorkPackage" as WbsNodeType,
    status:      "NotStarted"  as WbsNodeStatus,
    wbsCode:     "",
    assignedTo:  "",
    durationDays: "",
    color:       "",
  });

  useEffect(() => {
    if (node) {
      setForm({
        title:        node.title,
        description:  node.description ?? "",
        nodeType:     node.nodeType,
        status:       node.status ?? "NotStarted",
        wbsCode:      node.wbsCode ?? "",
        assignedTo:   node.assignedTo ?? "",
        durationDays: node.durationDays?.toString() ?? "",
        color:        node.color ?? "",
      });
    }
  }, [nodeId, node?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!node) return null;

  const isRoot = !node.parentNodeId;

  const PRESET_COLORS = [
    "#0f172a", "#1d4ed8", "#15803d", "#b45309",
    "#7c3aed", "#db2777", "#0891b2", "#475569",
    "#7D7F63", "#c0392b",
  ];

  const handleSave = () => {
    updateNode({
      nodeId,
      body: {
        title:        form.title.trim() || node.title,
        description:  form.description || undefined,
        nodeType:     form.nodeType,
        status:       form.status,
        wbsCode:      form.wbsCode || undefined,
        assignedTo:   form.assignedTo || undefined,
        durationDays: form.durationDays ? parseInt(form.durationDays) : undefined,
        color:        form.color || undefined,
      },
    });
  };

  const handleDelete = () => setConfirmOpen(true);

  const fld = (label: string, child: React.ReactNode) => (
    <div>
      <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
        {label}
      </label>
      {child}
    </div>
  );

  const inputCls = "w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent bg-white";

  return (
    <div className="flex flex-col h-full bg-white border-l border-slate-200 overflow-hidden" style={{ width: 272 }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 flex-shrink-0">
        <h3 className="text-sm font-bold text-slate-800">{canEdit ? "Node Properties" : "Node Details"}</h3>
        <button
          onClick={onClose}
          className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:bg-slate-100 transition-colors"
        >
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
            <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708"/>
          </svg>
        </button>
      </div>

      {/* Fields — a disabled fieldset turns every control inside it read-only */}
      <fieldset disabled={!canEdit} className="flex-1 min-w-0 overflow-y-auto px-4 py-3 space-y-4 border-0 m-0">
        {fld("Title",
          <input
            className={inputCls}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
        )}

        {fld("Description",
          <textarea
            className={inputCls + " resize-none"}
            rows={2}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Optional description…"
          />
        )}

        {fld("Node type",
          <select
            className={inputCls}
            value={form.nodeType}
            onChange={(e) => setForm((f) => ({ ...f, nodeType: e.target.value as WbsNodeType }))}
          >
            {NODE_TYPES_LIST.map((t) => (
              <option key={t} value={t}>{t.replace(/([A-Z])/g, " $1").trim()}</option>
            ))}
          </select>
        )}

        {fld("Status",
          <select
            className={inputCls}
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as WbsNodeStatus }))}
          >
            {NODE_STATUS_LIST.map((s) => (
              <option key={s} value={s}>{s.replace(/([A-Z])/g, " $1").trim()}</option>
            ))}
          </select>
        )}

        <div className="grid grid-cols-2 gap-3">
          {fld("WBS Code",
            <input
              className={inputCls}
              value={form.wbsCode}
              onChange={(e) => setForm((f) => ({ ...f, wbsCode: e.target.value }))}
              placeholder="e.g. 1.2.3"
            />
          )}
          {fld("Duration (days)",
            <input
              type="number"
              min={0}
              className={inputCls}
              value={form.durationDays}
              onChange={(e) => setForm((f) => ({ ...f, durationDays: e.target.value }))}
              placeholder="e.g. 5"
            />
          )}
        </div>

        {fld("Assigned to",
          <input
            className={inputCls}
            value={form.assignedTo}
            onChange={(e) => setForm((f) => ({ ...f, assignedTo: e.target.value }))}
            placeholder="Name or team…"
          />
        )}

        {fld("Color",
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, color: c }))}
                  className="w-6 h-6 rounded-full border-2 transition-all"
                  style={{
                    background:   c,
                    borderColor:  form.color === c ? "#fff" : "transparent",
                    boxShadow:    form.color === c ? `0 0 0 2px ${c}` : "none",
                  }}
                />
              ))}
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, color: "" }))}
                className="w-6 h-6 rounded-full border border-slate-200 text-[9px] text-slate-400 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </fieldset>

      {/* Actions */}
      {canEdit && (
      <div className="flex-shrink-0 px-4 py-3 border-t border-slate-100 space-y-2">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full flex items-center justify-center gap-2 py-2 text-sm font-semibold bg-primary-700 theme-fixed hover:bg-primary-600 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          {isSaving ? <Spinner size="xs" className="text-white" /> : null}
          Save Changes
        </button>

        <button
          onClick={() => onAddChild(nodeId)}
          className="w-full py-2 text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors border border-primary-100"
        >
          + Add Child Node
        </button>

        {!isRoot && (
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            {isDeleting ? <Spinner size="xs" className="text-red-500" /> : (
              <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
                <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z"/>
              </svg>
            )}
            Delete Node
          </button>
        )}
      </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => deleteNode(nodeId, { onSuccess: () => { setConfirmOpen(false); onClose(); } })}
        loading={isDeleting}
        title="Delete node?"
        message="This will permanently delete this node and all its children. This action cannot be undone."
        confirmLabel="Delete Node"
      />
    </div>
  );
}

// ─── New Document Modal ───────────────────────────────────────────────────────

function NewDocumentModal({
  open,
  onClose,
  onCreate,
  isCreating,
}: {
  open:       boolean;
  onClose:    () => void;
  onCreate:   (title: string, methodology: SrsMethodology, templateId?: string, description?: string) => void;
  isCreating: boolean;
}) {
  const [title,       setTitle]       = useState("");
  const [description, setDescription] = useState("");
  const [methodology, setMethodology] = useState<SrsMethodology>("Agile");
  const [useTemplate, setUseTemplate] = useState(false);
  const [templateId,  setTemplateId]  = useState("");

  const { data: templates = [], isLoading: tplLoading } = useWbsTemplates();

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate(title.trim(), methodology, useTemplate && templateId ? templateId : undefined, description.trim() || undefined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">New WBS Document</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100">
            <svg viewBox="0 0 16 16" className="w-4 h-4" fill="currentColor">
              <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Project title <span className="text-red-500">*</span>
            </label>
            <input
              autoFocus type="text"
              placeholder="e.g. E-Commerce Platform v2"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Description <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="Brief overview…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Development methodology</label>
            <div className="grid grid-cols-4 gap-2">
              {METHODOLOGIES.map((m) => (
                <button
                  key={m} type="button" onClick={() => setMethodology(m)}
                  className={cn(
                    "px-2 py-1.5 text-xs font-medium rounded-lg border-2 transition-all",
                    methodology === m
                      ? "border-primary-500 bg-primary-50 text-primary-700"
                      : "border-slate-200 text-slate-500 hover:border-slate-300"
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox" checked={useTemplate}
                onChange={(e) => setUseTemplate(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-slate-700">Start from a template</span>
            </label>

            {useTemplate && (
              tplLoading ? (
                <div className="flex items-center gap-2 text-xs text-slate-400"><Spinner size="xs" /> Loading…</div>
              ) : templates.length === 0 ? (
                <p className="text-xs text-slate-400">No templates available.</p>
              ) : (
                <div className="grid grid-cols-1 gap-2 max-h-44 overflow-y-auto">
                  {templates.map((t) => (
                    <button
                      key={t.id} type="button" onClick={() => setTemplateId(t.id)}
                      className={cn(
                        "text-left px-3 py-2.5 rounded-lg border text-sm transition-all",
                        templateId === t.id ? "border-primary-400 bg-primary-50" : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="font-medium text-slate-800">{t.title}</div>
                      {t.description && <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">{t.description}</div>}
                      {t.nodeCount != null && (
                        <span className="text-[10px] text-slate-400 mt-0.5 block">{t.nodeCount} nodes</span>
                      )}
                    </button>
                  ))}
                </div>
              )
            )}
          </div>

          <div className="flex justify-end gap-3 pt-1 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button
              type="submit" disabled={!title.trim() || isCreating}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary-600 theme-fixed hover:bg-primary-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating && <Spinner size="xs" className="text-white" />}
              Create Document
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Document Sidebar ─────────────────────────────────────────────────────────

function DocumentSidebar({
  documents,
  selectedId,
  onSelect,
  onNew,
  loading,
}: {
  documents:  WbsDocumentSummary[];
  selectedId: string | null;
  onSelect:   (id: string) => void;
  onNew:      () => void;
  loading:    boolean;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex-shrink-0 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">WBS Projects</p>
        <span className="text-xs text-slate-300">{documents.length}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 min-h-0">
        {loading ? (
          <div className="flex items-center justify-center py-8"><Spinner size="md" className="text-primary-500" /></div>
        ) : documents.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <p className="text-xs text-slate-400">No documents yet.</p>
            <p className="text-xs text-slate-300 mt-1">Click + New to start.</p>
          </div>
        ) : (
          <ul className="space-y-0.5">
            {documents.map((d) => (
              <li key={d.id}>
                <button
                  onClick={() => onSelect(d.id)}
                  className={cn(
                    "w-full text-left px-3 py-2.5 rounded-lg transition-all duration-150",
                    selectedId === d.id ? "bg-primary-600 theme-fixed text-white shadow-sm" : "hover:bg-slate-100 text-slate-700"
                  )}
                >
                  <p className="text-xs font-semibold truncate leading-snug">{d.title}</p>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    {d.methodology && (
                      <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-md", selectedId === d.id ? "bg-white/20 text-white" : "bg-primary-50 text-primary-700")}>
                        {d.methodology}
                      </span>
                    )}
                    {d.status && (
                      <span className={cn("text-[10px] px-1.5 py-0.5 rounded-md", selectedId === d.id ? "bg-white/15 text-white" : DOC_STATUS_COLORS[d.status])}>
                        {d.status}
                      </span>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex-shrink-0 px-3 py-3 border-t border-slate-100">
        <button
          onClick={onNew}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors border border-primary-100"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/>
          </svg>
          New Document
        </button>
      </div>
    </div>
  );
}

// ─── Main WbsPlanner ─────────────────────────────────────────────────────────

export function WbsPlanner() {
  const user      = useAuthStore((s) => s.user);
  // The canvas takes colours as props, not classes, so it needs to be told the theme.
  const isDark    = useThemeStore((s) => s.resolved === "dark");
  const isTeacher = user?.role === "Teacher" || user?.role === "SuperAdmin";

  const { data: documents = [], isLoading: docsLoading } = useWbsDocuments();

  const [selectedDocId,  setSelectedDocId]  = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [newDocModal,    setNewDocModal]     = useState(false);
  const [confirmDocOpen, setConfirmDocOpen] = useState(false);

  const { data: doc, isLoading: docLoading } = useWbsDocument(selectedDocId);

  // Someone else's published document opens view-only.
  const canEdit = useCanEdit(doc);

  const { mutate: createDoc,       isPending: isCreating  } = useCreateWbsDocument();
  const { mutate: updateDoc,       isPending: isUpdating  } = useUpdateWbsDocument(selectedDocId ?? "");
  const { mutate: deleteDoc,       isPending: isDeleting  } = useDeleteWbsDocument();
  const { mutate: addNode,         isPending: isAddingNode} = useAddWbsNode(selectedDocId ?? "");
  const { mutate: updatePositions                                            } = useUpdateWbsNodePositions(selectedDocId ?? "");
  const { mutate: setVisibility,   isPending: isTogglingPublish             } = useSetWbsVisibility(selectedDocId ?? "");

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<RFNode>([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<RFEdge>([]);

  // Track whether the RF canvas has been initialised for this doc to avoid resetting on refetch
  const docIdRef = useRef<string | null>(null);

  useOpenDocFromUrl((id) => { setSelectedDocId(id); setSelectedNodeId(null); docIdRef.current = null; });

  // Rebuild RF elements when document changes identity
  useEffect(() => {
    if (!doc) { setRfNodes([]); setRfEdges([]); docIdRef.current = null; return; }

    const autoPos = computeAutoLayout(doc.nodes ?? []);
    const { nodes, edges } = buildFlowElements(doc.nodes ?? [], autoPos, setSelectedNodeId);

    if (docIdRef.current !== doc.id) {
      // Fresh document — full reset
      docIdRef.current = doc.id;
      setRfNodes(nodes);
      setRfEdges(edges);
    } else {
      // Same document updated (node added/deleted) — merge positions
      setRfNodes((prev) => {
        const posMap = new Map(prev.map((n) => [n.id, n.position]));
        return nodes.map((n) => ({ ...n, position: posMap.get(n.id) ?? n.position }));
      });
      setRfEdges(edges);
    }
  }, [doc?.id, countAllNodes(doc?.nodes ?? [])]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist drag positions to API (debounced per-node)
  const dragTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const onNodeDragStop = useCallback(
    (_evt: unknown, node: RFNode) => {
      if (!selectedDocId || !canEdit) return;
      const id = node.id;
      const existing = dragTimers.current.get(id);
      if (existing) clearTimeout(existing);
      dragTimers.current.set(
        id,
        setTimeout(() => {
          updatePositions({
            nodes: [{ nodeId: id, positionX: node.position.x, positionY: node.position.y }],
          });
          dragTimers.current.delete(id);
        }, 800),
      );
    },
    [selectedDocId, canEdit, updatePositions],
  );

  const handleAutoLayout = useCallback(() => {
    if (!doc) return;
    const autoPos = computeAutoLayout(doc.nodes ?? []);
    setRfNodes((prev) =>
      prev.map((n) => ({ ...n, position: autoPos.get(n.id) ?? n.position }))
    );
  }, [doc, setRfNodes]);

  const handleAddRootNode = useCallback(() => {
    if (!selectedDocId) return;
    addNode({ title: "New Project", nodeType: "Project", orderIndex: 1, parentNodeId: null });
  }, [selectedDocId, addNode]);

  const handleAddChild = useCallback(
    (parentId: string) => {
      if (!selectedDocId) return;
      const siblings = (() => {
        function count(nodes: WbsNode[]): number {
          for (const n of nodes) {
            if (n.id === parentId) return (n.children ?? []).length + 1;
            const r = count(n.children ?? []);
            if (r > 0) return r;
          }
          return 1;
        }
        return count(doc?.nodes ?? []);
      })();
      addNode({
        title:       "New Node",
        nodeType:    "WorkPackage",
        orderIndex:  siblings,
        parentNodeId: parentId,
      });
    },
    [selectedDocId, doc, addNode],
  );

  const handleCreateDoc = useCallback(
    (title: string, methodology: SrsMethodology, templateId?: string, description?: string) => {
      createDoc(
        { title, methodology, templateId, description },
        {
          onSuccess: (newId) => {
            setNewDocModal(false);
            setTimeout(() => { setSelectedDocId(newId); setSelectedNodeId(null); }, 300);
          },
        },
      );
    },
    [createDoc],
  );

  const handleDeleteDoc = useCallback(() => {
    if (!selectedDocId) return;
    setConfirmDocOpen(true);
  }, [selectedDocId]);

  // ── Meta bar state (title, status, version) ──────────────────────────────
  const [localStatus,  setLocalStatus]  = useState<WbsDocumentStatus>("Draft");
  const [localVersion, setLocalVersion] = useState("");
  const updateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (doc) { setLocalStatus(doc.status ?? "Draft"); setLocalVersion(doc.version ?? ""); }
  }, [doc?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMetaUpdate = useCallback(
    (field: "title" | "status" | "version", value: string) => {
      if (!selectedDocId) return;
      if (field === "status")  setLocalStatus(value as WbsDocumentStatus);
      if (field === "version") setLocalVersion(value);
      if (updateTimer.current) clearTimeout(updateTimer.current);
      const doUpdate = () =>
        updateDoc({
          title:   field === "title"   ? value : doc?.title,
          status:  field === "status"  ? (value as WbsDocumentStatus) : localStatus,
          version: field === "version" ? value : localVersion,
        });
      if (field === "version") { updateTimer.current = setTimeout(doUpdate, 900); }
      else doUpdate();
    },
    [selectedDocId, doc, updateDoc, localStatus, localVersion],
  );

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex gap-4" style={{ height: "calc(100vh - 132px)" }}>

      {/* Document sidebar */}
      <div className="w-56 flex-shrink-0 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
        <DocumentSidebar
          documents={documents}
          selectedId={selectedDocId}
          onSelect={(id) => { setSelectedDocId(id); setSelectedNodeId(null); docIdRef.current = null; }}
          onNew={() => setNewDocModal(true)}
          loading={docsLoading}
        />
      </div>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 rounded-xl border border-slate-200 overflow-hidden bg-slate-50">

        {docLoading && selectedDocId ? (
          <div className="flex-1 flex items-center justify-center">
            <Spinner size="lg" className="text-primary-400" />
          </div>

        ) : doc ? (
          <div className="flex flex-1 min-h-0 flex-col">
            {/* Meta bar */}
            <div className="flex-shrink-0 flex items-center gap-3 px-5 py-2.5 bg-white border-b border-slate-200">
              <MetaTitle
                title={doc.title}
                canEdit={canEdit}
                onSave={(v) => handleMetaUpdate("title", v)}
              />
              {doc.methodology && (
                <span className="flex-shrink-0 px-2 py-0.5 text-xs font-semibold rounded-md bg-primary-50 text-primary-700 border border-primary-100">
                  {doc.methodology}
                </span>
              )}
              {canEdit ? (
                <>
                  <select
                    value={localStatus}
                    onChange={(e) => handleMetaUpdate("status", e.target.value)}
                    className={cn("flex-shrink-0 px-2 py-1 text-xs font-medium rounded-lg border-0 focus:outline-none focus:ring-1 focus:ring-primary-400 cursor-pointer", DOC_STATUS_COLORS[localStatus])}
                  >
                    {(["Draft","InReview","Approved","Archived"] as WbsDocumentStatus[]).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <input
                    type="text" value={localVersion}
                    onChange={(e) => handleMetaUpdate("version", e.target.value)}
                    placeholder="v1.0"
                    className="w-16 px-2 py-1 text-xs text-slate-600 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-400 text-center"
                  />
                </>
              ) : (
                <>
                  <span className={cn("flex-shrink-0 px-2 py-1 text-xs font-medium rounded-lg", DOC_STATUS_COLORS[localStatus])}>
                    {localStatus}
                  </span>
                  {localVersion && <span className="flex-shrink-0 text-xs text-slate-500">{localVersion}</span>}
                </>
              )}
              {isUpdating && <Spinner size="xs" className="text-primary-500 flex-shrink-0" />}
              <div className="flex-1" />

              {!canEdit && <ViewOnlyBadge what="document" />}

              {/* Publish toggle — the author, when a teacher or admin */}
              {isTeacher && canEdit && (
                <button
                  onClick={() => setVisibility({ isPublished: !doc.isPublished })}
                  disabled={isTogglingPublish}
                  title={doc.isPublished ? "Unpublish document" : "Publish to students"}
                  className={cn(
                    "flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-60",
                    doc.isPublished
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  )}
                >
                  {isTogglingPublish ? (
                    <Spinner size="xs" className="text-current" />
                  ) : (
                    <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", doc.isPublished ? "bg-emerald-500" : "bg-slate-400")} />
                  )}
                  {doc.isPublished ? "Published" : "Unpublished"}
                </button>
              )}

              {canEdit && (
              <button
                onClick={handleDeleteDoc} disabled={isDeleting}
                title="Delete document"
                className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              >
                {isDeleting ? <Spinner size="xs" className="text-red-400" /> : (
                  <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
                    <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z"/>
                  </svg>
                )}
              </button>
              )}
            </div>

            {/* Canvas + properties panel */}
            <div className="flex flex-1 min-h-0">
              {/* React Flow canvas */}
              <div className="flex-1 min-w-0 min-h-0">
                <ReactFlow
                  nodes={rfNodes}
                  edges={rfEdges}
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChange}
                  onNodeDragStop={onNodeDragStop}
                  nodesDraggable={canEdit}
                  nodeTypes={NODE_TYPES}
                  fitView
                  fitViewOptions={{ padding: 0.2 }}
                  minZoom={0.2}
                  maxZoom={2}
                  proOptions={{ hideAttribution: true }}
                >
                  <Background
                    variant={BackgroundVariant.Dots}
                    gap={24}
                    size={1.5}
                    color={isDark ? "#3a3d30" : "#e2e8f0"}
                  />
                  <Controls showInteractive={false} />
                  <MiniMap
                    nodeColor={(n) => {
                      const d = n.data as unknown as WbsNodeData;
                      const type = NODE_TYPE_CFG[d.nodeType];
                      return d.color ?? (isDark ? type?.dark : type?.color) ?? "#475569";
                    }}
                    maskColor={isDark ? "rgba(20,21,15,0.75)" : "rgba(248,250,252,0.8)"}
                    style={{ width: 140, height: 90 }}
                  />

                  {/* Canvas toolbar */}
                  <Panel position="top-left">
                    <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 shadow-sm px-3 py-2">
                      <button
                        onClick={handleAutoLayout}
                        title="Auto-layout"
                        className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors px-2 py-1 rounded-lg hover:bg-slate-100"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
                          <path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h3A1.5 1.5 0 0 1 7 2.5v3A1.5 1.5 0 0 1 5.5 7h-3A1.5 1.5 0 0 1 1 5.5zM2.5 2a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5zm6.5.5A1.5 1.5 0 0 1 10.5 1h3A1.5 1.5 0 0 1 15 2.5v3A1.5 1.5 0 0 1 13.5 7h-3A1.5 1.5 0 0 1 9 5.5zm1.5-.5a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5zM1 10.5A1.5 1.5 0 0 1 2.5 9h3A1.5 1.5 0 0 1 7 10.5v3A1.5 1.5 0 0 1 5.5 15h-3A1.5 1.5 0 0 1 1 13.5zm1.5-.5a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5z"/>
                        </svg>
                        Auto-layout
                      </button>
                      {canEdit && (
                      <>
                      <div className="w-px h-4 bg-slate-200" />
                      <button
                        onClick={handleAddRootNode}
                        disabled={isAddingNode}
                        title="Add root node"
                        className="flex items-center gap-1.5 text-xs font-semibold text-primary-700 hover:text-primary-600 px-2 py-1 rounded-lg hover:bg-primary-50 transition-colors"
                      >
                        {isAddingNode ? <Spinner size="xs" className="text-primary-600" /> : (
                          <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/>
                          </svg>
                        )}
                        Add Node
                      </button>
                      </>
                      )}
                    </div>
                  </Panel>
                </ReactFlow>
              </div>

              {/* Properties panel */}
              {selectedNodeId && doc && (
                <NodePropertiesPanel
                  nodeId={selectedNodeId}
                  documentId={doc.id}
                  nodes={doc.nodes ?? []}
                  onClose={() => setSelectedNodeId(null)}
                  onAddChild={handleAddChild}
                  canEdit={canEdit}
                />
              )}
            </div>
          </div>

        ) : (
          /* Empty state */
          <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center px-8">
            <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center">
              <svg className="w-10 h-10 text-slate-300" viewBox="0 0 64 64" fill="none">
                <rect x="4" y="4" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
                <rect x="22" y="28" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
                <rect x="40" y="46" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
                <rect x="4" y="46" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
                <line x1="14" y1="18" x2="14" y2="28" stroke="currentColor" strokeWidth="2"/>
                <line x1="14" y1="28" x2="32" y2="28" stroke="currentColor" strokeWidth="2"/>
                <line x1="32" y1="42" x2="32" y2="46" stroke="currentColor" strokeWidth="2"/>
                <line x1="32" y1="46" x2="50" y2="46" stroke="currentColor" strokeWidth="2"/>
                <line x1="32" y1="46" x2="14" y2="46" stroke="currentColor" strokeWidth="2"/>
              </svg>
            </div>
            <div>
              <p className="text-base font-bold text-slate-600">No WBS document open</p>
              <p className="text-sm text-slate-400 mt-1 max-w-xs">
                Create a new WBS document, start from a template, or select an existing one.
              </p>
            </div>
            <button
              onClick={() => setNewDocModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-primary-600 theme-fixed hover:bg-primary-500 text-white rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/>
              </svg>
              New WBS Document
            </button>
          </div>
        )}
      </div>

      <NewDocumentModal
        open={newDocModal}
        onClose={() => setNewDocModal(false)}
        onCreate={handleCreateDoc}
        isCreating={isCreating}
      />

      <ConfirmDialog
        open={confirmDocOpen}
        onClose={() => setConfirmDocOpen(false)}
        onConfirm={() =>
          deleteDoc(selectedDocId!, {
            onSuccess: () => {
              setConfirmDocOpen(false);
              setSelectedDocId(null);
              setSelectedNodeId(null);
            },
          })
        }
        loading={isDeleting}
        title="Delete document?"
        message="This will permanently delete this WBS document and all its nodes. This action cannot be undone."
        confirmLabel="Delete Document"
      />
    </div>
  );
}

// ─── Inline editable title ────────────────────────────────────────────────────

function MetaTitle({ title, canEdit, onSave }: { title: string; canEdit: boolean; onSave: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(title);
  useEffect(() => setVal(title), [title]);
  if (!canEdit) {
    return <h2 className="flex-1 min-w-0 text-base font-bold text-slate-900 truncate">{title}</h2>;
  }
  if (editing) {
    return (
      <input
        autoFocus
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onBlur={() => { setEditing(false); if (val.trim() && val !== title) onSave(val.trim()); }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") { setVal(title); setEditing(false); }
        }}
        className="flex-1 min-w-0 text-base font-bold text-slate-900 focus:outline-none border-b-2 border-primary-400 bg-transparent"
      />
    );
  }
  return (
    <button
      onClick={() => setEditing(true)}
      className="flex-1 min-w-0 text-left text-base font-bold text-slate-900 hover:text-primary-600 transition-colors truncate"
      title="Click to rename"
    >
      {title}
    </button>
  );
}
