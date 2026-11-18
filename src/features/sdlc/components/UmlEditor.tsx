import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAuthStore } from "@/store";
import Editor, { type Monaco } from "@monaco-editor/react";
import { Spinner }       from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cn } from "@/lib/utils";
import { umlApi } from "@/api";
import {
  useUmlDiagrams,
  useUmlDiagram,
  useCreateUmlDiagram,
  useUpdateUmlDiagram,
  useDeleteUmlDiagram,
  useSetUmlVisibility,
} from "../hooks/useUml";
import { useDebounce } from "@/hooks/useDebounce";
import { useOpenDocFromUrl } from "../hooks/useOpenDocFromUrl";
import { useCanEdit } from "../hooks/useCanEdit";
import { ViewOnlyBadge } from "./ViewOnlyBadge";
import type { UmlDiagramType } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

type DiagramTypeOption = { value: UmlDiagramType; label: string; icon: string };

const DIAGRAM_TYPES: DiagramTypeOption[] = [
  { value: "class",     label: "Class",     icon: "⬡" },
  { value: "sequence",  label: "Sequence",  icon: "↔" },
  { value: "usecase",   label: "Use Case",  icon: "○" },
  { value: "activity",  label: "Activity",  icon: "◇" },
  { value: "component", label: "Component", icon: "▣" },
];

// ─── PlantUML starter templates ───────────────────────────────────────────────

const TEMPLATES: Record<UmlDiagramType, string> = {
  class: `@startuml
title Class Diagram — Inheritance Example

abstract class Animal {
  # name: String
  # age: int
  + {abstract} speak(): String
  + toString(): String
}

class Dog {
  - breed: String
  + speak(): String
  + fetch(): void
}

class Cat {
  - indoor: boolean
  + speak(): String
  + purr(): void
}

interface Trainable {
  + train(command: String): boolean
}

Animal <|-- Dog
Animal <|-- Cat
Dog    ..|> Trainable

@enduml`,

  sequence: `@startuml
title Sequence Diagram — User Login Flow

actor        User
participant  "Frontend"  as FE
participant  "Auth API"  as API
database     "Keycloak"  as KC

User -> FE  : Enter credentials
FE   -> API : POST /api/auth/login
API  -> KC  : Verify user & password
KC  --> API : Access + Refresh tokens
API --> FE  : { access_token, refresh_token }
FE  --> User: Redirect to Dashboard

note over FE,API
  Token is stored in localStorage
  and attached to every request
  via Axios interceptor
end note

@enduml`,

  usecase: `@startuml
left to right direction
title Use Case Diagram — Learning Platform

actor Student
actor Teacher
actor "Super Admin" as Admin

rectangle "eLearning Platform" {
  usecase "View Lessons"       as UC1
  usecase "Run Code"           as UC2
  usecase "View Expected Out"  as UC3
  usecase "Create Lesson"      as UC4
  usecase "Edit Code Example"  as UC5
  usecase "Save to Database"   as UC6
  usecase "Manage Users"       as UC7
}

Student --> UC1
Student --> UC2
Student --> UC3

Teacher --> UC1
Teacher --> UC4
Teacher --> UC5
Teacher --> UC6

Admin   --> UC7
Admin   --> UC4
Admin   --> UC5

@enduml`,

  activity: `@startuml
title Activity Diagram — Code Submission Flow

|Student|
start
:Open Playground;
:Select Lesson;

|System|
:Load Code Examples;
:Display in Editor;

|Student|
:Edit Code;

repeat
  :Run Code;
  |System|
  :Execute in Sandbox;
  :Return Output;
  |Student|
  :Review Output;
repeat while (Needs Changes?) is (yes)
-> no;

:Compare with Expected Output;

if (Correct?) then (yes)
  :Mark as Understood;
else (no)
  :Read Explanation;
  :Try Again;
  stop
endif

stop

@enduml`,

  component: `@startuml
title Component Diagram — System Architecture

package "Frontend (React + Vite)" {
  [Auth Module]       as Auth
  [Playground UI]     as PG
  [UML Editor]        as UML
  [API Client]        as Client
}

package "Backend (C# .NET)" {
  [Auth Controller]   as AuthCtrl
  [Playground API]    as PGAPI
  [UML API]           as UMLAPI
  [Code Executor]     as Exec
}

database "PostgreSQL" as DB
cloud    "Keycloak"   as KC
node     "Docker"     as Docker

Auth   --> Client
PG     --> Client
UML    --> Client

Client --> AuthCtrl : JWT Bearer
Client --> PGAPI
Client --> UMLAPI

AuthCtrl --> KC    : OAuth 2.0
PGAPI    --> Exec  : Run Python/Java
PGAPI    --> DB
UMLAPI   --> Docker : PlantUML container
UMLAPI   --> DB

@enduml`,
};

// ─── PlantUML Monaco language ─────────────────────────────────────────────────

function registerPlantUmlLanguage(monaco: Monaco) {
  const LANG_ID = "plantuml";
  if (monaco.languages.getLanguages().some((l: { id: string }) => l.id === LANG_ID)) return;

  monaco.languages.register({ id: LANG_ID, extensions: [".puml", ".plantuml", ".pu"] });

  monaco.languages.setMonarchTokensProvider(LANG_ID, {
    defaultToken: "",
    tokenizer: {
      root: [
        // @startuml / @enduml / @startjson etc.
        // CRITICAL: wrap @ in a character class [@] so Monarch does NOT
        // treat it as a reference to a named rule (which causes a crash).
        [/[@](?:start|end)\w*/, "keyword.control"],

        // Line comments — PlantUML uses a single quote ' as the comment char
        [/'[^\n]*/, "comment"],

        // Block comments  /* ... */
        [/\/\*/, "comment", "@blockComment"],

        // Preprocessor & skinparam
        [/[!]\w+\b/, "keyword.other"],
        [/\bskinparam\b/, "keyword.other"],

        // Structural / type keywords
        [
          /\b(?:class|interface|abstract|enum|actor|usecase|participant|boundary|control|entity|database|collections|queue|component|package|namespace|node|cloud|rectangle|frame|folder|stack|card|hexagon|label|person|artifact|file|storage|agent)\b/,
          "keyword.type",
        ],

        // Visibility sigils before a member name
        [/[+\-#~](?=\s*\w)/, "keyword"],

        // OOP access modifiers
        [/\b(?:public|private|protected|static|final|override|abstract)\b/, "keyword"],

        // Flow / behaviour keywords
        [
          /\b(?:start|stop|end|if|then|else|elseif|endif|while|endwhile|repeat|fork|split|note|over|left|right|of|as|is|title|legend|header|footer|newpage|autonumber|ref|opt|loop|break|alt|group|critical|activate|deactivate|destroy|return|create|box|lifeline|delay|divider|hide|show|remove|restore|together|top|bottom|direction|to|again)\b/,
          "keyword",
        ],

        // Quoted strings
        [/"[^"]*"/, "string"],

        // UML arrows — longer patterns first to avoid partial matches
        [/<\|--|--\|>|<\.\.|\.\.>|\*--|--\*|o--|--o/, "keyword.operator"],
        [/->|<-|-->|<--|\.\.>|<\.\./, "keyword.operator"],

        // Numbers
        [/\b\d+\b/, "number"],

        // Colour literals  #RRGGBB / #RGB / #name
        [/#[0-9a-fA-F]{6}\b/, "string.color"],
        [/#[0-9a-fA-F]{3}\b/, "string.color"],
        [/#\w+/, "string.color"],

        // Plain identifiers
        [/[a-zA-Z_]\w*/, "identifier"],

        // Braces & brackets
        [/[{}()\[\]]/, "delimiter"],

        // Colon — message separator in sequence diagrams
        [/:/, "delimiter"],
      ],
      blockComment: [
        [/[^/*]+/, "comment"],
        [/\*\//, "comment", "@pop"],
        [/[/*]/, "comment"],
      ],
    },
  } as Parameters<typeof monaco.languages.setMonarchTokensProvider>[1]);

  monaco.editor.defineTheme("plantuml-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword.control",   foreground: "C586C0", fontStyle: "bold" },
      { token: "keyword.type",      foreground: "4EC9B0" },
      { token: "keyword.operator",  foreground: "D4D4D4" },
      { token: "keyword.other",     foreground: "9CDCFE" },
      { token: "keyword",           foreground: "569CD6" },
      { token: "string",            foreground: "CE9178" },
      { token: "string.color",      foreground: "B5CEA8" },
      { token: "comment",           foreground: "6A9955", fontStyle: "italic" },
      { token: "number",            foreground: "B5CEA8" },
      { token: "identifier",        foreground: "9CDCFE" },
      { token: "delimiter",         foreground: "D4D4D4" },
    ],
    colors: {},
  });
}

// ─── New Diagram Modal ────────────────────────────────────────────────────────

function NewDiagramModal({
  open,
  onClose,
  onCreate,
  isCreating,
}: {
  open:       boolean;
  onClose:    () => void;
  onCreate:   (title: string, type: UmlDiagramType) => void;
  isCreating: boolean;
}) {
  const [title, setTitle] = useState("");
  const [type,  setType]  = useState<UmlDiagramType>("class");

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate(title.trim(), type);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">New Diagram</h2>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
          >
            <svg viewBox="0 0 16 16" className="w-4 h-4" fill="currentColor">
              <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Diagram title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. User Authentication Flow"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Diagram type
            </label>
            <div className="grid grid-cols-5 gap-2">
              {DIAGRAM_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={cn(
                    "flex flex-col items-center gap-1 p-2 rounded-lg border-2 text-xs font-medium transition-all",
                    type === t.value
                      ? "border-primary-500 bg-primary-50 text-primary-700"
                      : "border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50"
                  )}
                >
                  <span className="text-lg leading-none">{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || isCreating}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary-600 theme-fixed hover:bg-primary-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating ? <Spinner size="xs" className="text-white" /> : null}
              Create Diagram
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Diagram List Sidebar ─────────────────────────────────────────────────────

function DiagramSidebar({
  diagrams,
  selectedId,
  onSelect,
  onNew,
  loading,
}: {
  diagrams:   ReturnType<typeof useUmlDiagrams>["data"];
  selectedId: string | null;
  onSelect:   (id: string) => void;
  onNew:      () => void;
  loading:    boolean;
}) {
  const list = diagrams ?? [];

  const typeIcon = (t?: string) => {
    const found = DIAGRAM_TYPES.find((d) => d.value === t);
    return found?.icon ?? "◻";
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-shrink-0 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          My Diagrams
        </p>
        <span className="text-xs text-slate-300">{list.length}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 min-h-0">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Spinner size="md" className="text-primary-500" />
          </div>
        ) : list.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <p className="text-xs text-slate-400">No diagrams yet.</p>
            <p className="text-xs text-slate-300 mt-1">Click + New to start.</p>
          </div>
        ) : (
          <ul className="space-y-0.5">
            {list.map((d) => (
              <li key={d.id}>
                <button
                  onClick={() => onSelect(d.id)}
                  className={cn(
                    "w-full text-left px-3 py-2.5 rounded-lg transition-all duration-150 group",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400",
                    selectedId === d.id
                      ? "bg-primary-600 theme-fixed text-white shadow-sm"
                      : "hover:bg-slate-100 text-slate-700"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex-shrink-0 text-sm",
                        selectedId === d.id ? "opacity-90" : "text-slate-400"
                      )}
                    >
                      {typeIcon(d.diagramType)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate leading-snug">
                        {d.title}
                      </p>
                      {d.diagramType && (
                        <p
                          className={cn(
                            "text-[10px] capitalize mt-0.5",
                            selectedId === d.id
                              ? "text-primary-200"
                              : "text-slate-400"
                          )}
                        >
                          {d.diagramType}
                        </p>
                      )}
                    </div>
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
            <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2" />
          </svg>
          New Diagram
        </button>
      </div>
    </div>
  );
}

// ─── Preview Panel ────────────────────────────────────────────────────────────

function PreviewPanel({
  svg,
  isRendering,
  hasContent,
}: {
  svg:         string;
  isRendering: boolean;
  hasContent:  boolean;
}) {
  const [zoom, setZoom] = useState(100);

  // Shown as an image, never inserted into the page as markup. The SVG is built from
  // diagram text that may be someone else's (a published diagram opened view-only), and
  // an <img> cannot run script or reach this page, whatever the SVG contains.
  const url = useMemo(
    () => (svg ? URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })) : null),
    [svg],
  );
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-2 bg-white border-b border-slate-200">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Preview
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setZoom((z) => Math.max(25, z - 25))}
            aria-label="Zoom out"
            title="Zoom out"
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:bg-slate-100 text-xs font-bold"
          >
            −
          </button>
          <span className="text-xs text-slate-500 w-9 text-center">{zoom}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(200, z + 25))}
            aria-label="Zoom in"
            title="Zoom in"
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:bg-slate-100 text-xs font-bold"
          >
            +
          </button>
          <button
            onClick={() => setZoom(100)}
            className="px-1.5 h-6 flex items-center justify-center rounded text-slate-400 hover:bg-slate-100 text-xs"
            aria-label="Reset zoom"
            title="Reset zoom"
          >
            ↺
          </button>
        </div>
      </div>

      {/* SVG display */}
      <div className="flex-1 overflow-auto bg-white p-4">
        {isRendering ? (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <Spinner size="lg" className="text-primary-400" />
            <p className="text-sm text-slate-400">Rendering…</p>
          </div>
        ) : !hasContent ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <svg className="w-16 h-16 text-slate-200" viewBox="0 0 64 64" fill="none">
              <rect x="8" y="8" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="2" />
              <rect x="20" y="20" width="24" height="8" rx="2" fill="currentColor" />
              <line x1="32" y1="28" x2="32" y2="36" stroke="currentColor" strokeWidth="2" />
              <circle cx="24" cy="40" r="4" fill="currentColor" />
              <circle cx="40" cy="40" r="4" fill="currentColor" />
            </svg>
            <p className="text-sm text-slate-400">Write PlantUML code to see your diagram here.</p>
            <p className="text-xs text-slate-300">Preview updates automatically as you type.</p>
          </div>
        ) : url ? (
          <div
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}
            className="flex items-start justify-center transition-transform duration-150"
          >
            <img src={url} alt="Diagram preview" className="max-w-none" />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
            <svg className="w-10 h-10 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            <p className="text-sm text-amber-600 font-medium">Render failed</p>
            <p className="text-xs text-slate-400">Check your PlantUML syntax.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main UmlEditor ───────────────────────────────────────────────────────────

export function UmlEditor() {
  const { data: diagrams, isLoading: diagramsLoading } = useUmlDiagrams();

  const user      = useAuthStore((s) => s.user);
  const isTeacher = user?.role === "Teacher" || user?.role === "SuperAdmin";

  // Active diagram selection
  const [selectedId,    setSelectedId]    = useState<string | null>(null);
  const [newModalOpen,  setNewModalOpen]  = useState(false);
  const [confirmOpen,   setConfirmOpen]   = useState(false);

  // Editor state
  const [content,   setContent]   = useState("");
  const [savedContent, setSavedContent] = useState("");
  const [title,     setTitle]     = useState("");
  const [savedTitle, setSavedTitle] = useState("");
  const [diagramType, setDiagramType] = useState<UmlDiagramType>("class");

  // Preview state
  const [svgContent,   setSvgContent]   = useState("");
  const [isRendering,  setIsRendering]  = useState(false);
  const renderAbortRef = useRef<AbortController | null>(null);

  const { data: loadedDiagram, isLoading: diagramLoading } = useUmlDiagram(selectedId);
  const { mutate: createDiagram,  isPending: isCreating         } = useCreateUmlDiagram();
  const { mutate: updateDiagram,  isPending: isSaving           } = useUpdateUmlDiagram();
  const { mutate: deleteDiagram,  isPending: isDeleting         } = useDeleteUmlDiagram();
  const { mutate: setVisibility,  isPending: isTogglingPublish  } = useSetUmlVisibility(selectedId ?? "");

  // Someone else's published diagram opens view-only.
  const canEdit = useCanEdit(loadedDiagram);

  // ── Sync loaded diagram into editor ────────────────────────────────────────

  useEffect(() => {
    if (loadedDiagram) {
      const c = loadedDiagram.content ?? "";
      const t = loadedDiagram.title   ?? "";
      const dt = (loadedDiagram.diagramType ?? "class") as UmlDiagramType;
      setContent(c);
      setSavedContent(c);
      setTitle(t);
      setSavedTitle(t);
      setDiagramType(dt);
      setSvgContent("");
    }
  }, [loadedDiagram?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Debounced live preview ─────────────────────────────────────────────────

  const debouncedContent = useDebounce(content, 1200);

  useEffect(() => {
    if (!debouncedContent.trim()) {
      // Also stop any render in flight and clear the spinner: an aborted request skips
      // its own clean-up, so without this "Rendering…" stayed on screen for good.
      renderAbortRef.current?.abort();
      setSvgContent("");
      setIsRendering(false);
      return;
    }

    // Cancel any in-flight render
    renderAbortRef.current?.abort();
    const ctrl = new AbortController();
    renderAbortRef.current = ctrl;

    setIsRendering(true);

    umlApi
      // The signal actually cancels the request; before, it was only checked afterwards.
      .renderLive(debouncedContent, ctrl.signal)
      .then((svg) => {
        if (!ctrl.signal.aborted) {
          setSvgContent(typeof svg === "string" ? svg : "");
          setIsRendering(false);
        }
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setSvgContent("");
          setIsRendering(false);
        }
      });

    return () => ctrl.abort();
  }, [debouncedContent]);

  // ── Derived state ─────────────────────────────────────────────────────────

  const isContentDirty = selectedId ? content !== savedContent : false;
  const isTitleDirty   = selectedId ? title   !== savedTitle   : false;
  const isDirty        = isContentDirty || isTitleDirty;

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCreate = useCallback(
    (newTitle: string, type: UmlDiagramType) => {
      const template = TEMPLATES[type];
      createDiagram(
        { title: newTitle, content: template, diagramType: type },
        {
          onSuccess: (newId) => {
            setNewModalOpen(false);
            // Select the new diagram after a brief delay for the list to refresh
            setTimeout(() => setSelectedId(newId), 300);
          },
        }
      );
    },
    [createDiagram]
  );

  const handleSave = useCallback(() => {
    if (!selectedId) return;
    updateDiagram(
      { id: selectedId, body: { title, content, diagramType } },
      {
        onSuccess: () => {
          setSavedContent(content);
          setSavedTitle(title);
        },
      }
    );
  }, [selectedId, title, content, diagramType, updateDiagram]);

  const handleDelete = useCallback(() => {
    if (!selectedId) return;
    setConfirmOpen(true);
  }, [selectedId]);

  const handleSelectDiagram = (id: string) => {
    if (id === selectedId) return;
    setSelectedId(id);
    setSvgContent("");
  };

  useOpenDocFromUrl(handleSelectDiagram);

  const handleBeforeMount = useCallback((monaco: Monaco) => {
    registerPlantUmlLanguage(monaco);
  }, []);

  // ── Render ─────────────────────────────────────────────────────────────────

  const editorLabel = selectedId
    ? (diagrams?.find((d) => d.id === selectedId)?.title ?? title)
    : null;

  return (
    <div className="flex gap-4" style={{ height: "calc(100vh - 132px)" }}>

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <div className="w-56 flex-shrink-0 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
        <DiagramSidebar
          diagrams={diagrams}
          selectedId={selectedId}
          onSelect={handleSelectDiagram}
          onNew={() => setNewModalOpen(true)}
          loading={diagramsLoading}
        />
      </div>

      {/* ── Editor + Preview ─────────────────────────────────────────────── */}
      <div className="flex-1 flex min-w-0 min-h-0 gap-0 rounded-xl border border-slate-200 overflow-hidden">

        {/* Editor column */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-900 theme-fixed">

          {/* Editor toolbar */}
          <div className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5 bg-slate-800 theme-fixed border-b border-slate-700 min-h-[46px]">
            {selectedId ? (
              <>
                {/* Title input */}
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  readOnly={!canEdit}
                  placeholder="Diagram title…"
                  className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-white placeholder-slate-500 focus:outline-none border-b border-transparent focus:border-slate-500 pb-0.5 transition-colors"
                />

                {/* Diagram type selector */}
                <select
                  value={diagramType}
                  onChange={(e) => setDiagramType(e.target.value as UmlDiagramType)}
                  disabled={!canEdit}
                  className="px-2 py-1 bg-slate-700 border border-slate-600 rounded text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-primary-400 cursor-pointer disabled:cursor-default disabled:opacity-80"
                >
                  {DIAGRAM_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.icon} {t.label}
                    </option>
                  ))}
                </select>

                {!canEdit && loadedDiagram && <ViewOnlyBadge what="diagram" dark />}

                {/* Dirty indicator */}
                {canEdit && isDirty && (
                  <span className="text-xs text-amber-400 flex items-center gap-1 flex-shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    Unsaved
                  </span>
                )}

                {/* Save */}
                {canEdit && (
                <button
                  onClick={handleSave}
                  disabled={isSaving || !isDirty}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors border flex-shrink-0",
                    isDirty
                      ? "bg-primary-600 theme-fixed hover:bg-primary-500 border-primary-500 text-white"
                      : "bg-slate-700 border-slate-600 text-slate-500 cursor-not-allowed"
                  )}
                >
                  {isSaving ? (
                    <Spinner size="xs" className="text-white" />
                  ) : (
                    <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M2 1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H9.5a1 1 0 0 0-1 1v7.293l2.646-2.647a.5.5 0 0 1 .708.708l-3.5 3.5a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L7.5 9.293V2a2 2 0 0 1 2-2H14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h2.5a.5.5 0 0 1 0 1z" />
                    </svg>
                  )}
                  Save
                </button>
                )}

                {/* Publish toggle — the author, when a teacher or admin */}
                {isTeacher && canEdit && (
                  <button
                    onClick={() => setVisibility({ isPublished: !loadedDiagram?.isPublished })}
                    disabled={isTogglingPublish}
                    title={loadedDiagram?.isPublished ? "Unpublish diagram" : "Publish to students"}
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors flex-shrink-0 disabled:opacity-60",
                      loadedDiagram?.isPublished
                        ? "bg-emerald-900/40 border-emerald-700 text-emerald-400 hover:bg-emerald-900/60"
                        : "bg-slate-700 border-slate-600 text-slate-400 hover:bg-slate-600"
                    )}
                  >
                    {isTogglingPublish ? (
                      <Spinner size="xs" className="text-current" />
                    ) : (
                      <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", loadedDiagram?.isPublished ? "bg-emerald-400" : "bg-slate-500")} />
                    )}
                    {loadedDiagram?.isPublished ? "Published" : "Unpublished"}
                  </button>
                )}

                {/* Delete */}
                {canEdit && (
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  title="Delete this diagram"
                  className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-red-400 hover:bg-slate-700 transition-colors flex-shrink-0"
                >
                  {isDeleting ? (
                    <Spinner size="xs" className="text-red-400" />
                  ) : (
                    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z" />
                      <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z" />
                    </svg>
                  )}
                </button>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-500 italic">
                {diagramsLoading
                  ? "Loading…"
                  : "Select a diagram or create a new one"}
              </p>
            )}
          </div>

          {/* Monaco editor */}
          {diagramLoading && selectedId ? (
            <div className="flex-1 flex items-center justify-center">
              <Spinner size="lg" className="text-primary-400" />
            </div>
          ) : selectedId && loadedDiagram ? (
            <div className="flex-1 min-h-0">
              <Editor
                height="100%"
                language="plantuml"
                value={content}
                theme="plantuml-dark"
                beforeMount={handleBeforeMount}
                onChange={(val) => setContent(val ?? "")}
                options={{
                  readOnly:             !canEdit,
                  minimap:              { enabled: false },
                  fontSize:             13,
                  lineHeight:           21,
                  scrollBeyondLastLine: false,
                  wordWrap:             "on",
                  padding:              { top: 16, bottom: 16 },
                  renderLineHighlight:  "line",
                  fontFamily:           "'JetBrains Mono', 'Fira Code', Menlo, monospace",
                  fontLigatures:        true,
                  cursorBlinking:       "smooth",
                  smoothScrolling:      true,
                  tabSize:              2,
                  insertSpaces:         true,
                  automaticLayout:      true,
                  lineNumbers:          "on",
                  glyphMargin:          false,
                  folding:              true,
                  suggest:              { showWords: true },
                }}
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-8">
              {/* Illustration */}
              <div className="w-20 h-20 rounded-2xl bg-slate-800 theme-fixed flex items-center justify-center">
                <svg className="w-10 h-10 text-slate-600" viewBox="0 0 64 64" fill="none">
                  <rect x="8" y="8" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="2" />
                  <rect x="18" y="18" width="28" height="8" rx="2" fill="currentColor" opacity="0.4" />
                  <line x1="32" y1="26" x2="32" y2="36" stroke="currentColor" strokeWidth="2" opacity="0.4" />
                  <rect x="18" y="36" width="12" height="8" rx="2" fill="currentColor" opacity="0.4" />
                  <rect x="34" y="36" width="12" height="8" rx="2" fill="currentColor" opacity="0.4" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-400">No diagram open</p>
                <p className="text-xs text-slate-600 mt-1">
                  Select a saved diagram from the sidebar, or create a new one.
                </p>
              </div>
              <button
                onClick={() => setNewModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary-600 theme-fixed hover:bg-primary-500 text-white rounded-lg transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2" />
                </svg>
                New Diagram
              </button>
            </div>
          )}

          {/* PlantUML hint bar */}
          {selectedId && (
            <div className="flex-shrink-0 px-4 py-1.5 bg-slate-800/80 border-t border-slate-700 flex items-center gap-4">
              <span className="text-[10px] text-slate-500">PlantUML</span>
              <span className="text-[10px] text-slate-600">
                {editorLabel && `${canEdit ? "Editing" : "Viewing"}: ${editorLabel}`}
              </span>
              <span className="ml-auto text-[10px] text-slate-600 flex items-center gap-1">
                {isRendering && (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-pulse" />
                    Rendering preview…
                  </>
                )}
              </span>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="w-px bg-slate-200 flex-shrink-0" />

        {/* Preview column */}
        <div className="flex-1 flex flex-col min-w-0 bg-white">
          <PreviewPanel
            svg={svgContent}
            isRendering={isRendering}
            hasContent={!!content.trim()}
          />
        </div>
      </div>

      {/* New diagram modal */}
      <NewDiagramModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        onCreate={handleCreate}
        isCreating={isCreating}
      />

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() =>
          deleteDiagram(selectedId!, {
            onSuccess: () => {
              setConfirmOpen(false);
              setSelectedId(null);
              setContent("");
              setSavedContent("");
              setTitle("");
              setSavedTitle("");
              setSvgContent("");
            },
          })
        }
        loading={isDeleting}
        title="Delete diagram?"
        message="This will permanently delete this diagram. This action cannot be undone."
        confirmLabel="Delete Diagram"
      />
    </div>
  );
}
