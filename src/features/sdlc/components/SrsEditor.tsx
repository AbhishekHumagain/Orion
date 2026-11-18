import { useState, useEffect, useCallback, useRef } from "react";
import { useAuthStore } from "@/store";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "@tiptap/extension-link";
import Highlight from "@tiptap/extension-highlight";
import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import { Spinner }       from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cn } from "@/lib/utils";
import { sanitizeHtml } from "@/lib/sanitizeHtml";
import toast from "react-hot-toast";
import {
  useSrsDocuments,
  useSrsDocument,
  useSrsTemplates,
  useCreateSrsDocument,
  useUpdateSrsDocument,
  useDeleteSrsDocument,
  useAddSrsSection,
  useUpdateSrsSection,
  useDeleteSrsSection,
  useSetSrsVisibility,
} from "../hooks/useSrs";
import { useOpenDocFromUrl } from "../hooks/useOpenDocFromUrl";
import { useCanEdit } from "../hooks/useCanEdit";
import { ViewOnlyBadge } from "./ViewOnlyBadge";
import type {
  SrsDocumentSummary,
  SrsSection,
  SrsMethodology,
  SrsStatus,
} from "@/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const METHODOLOGY_COLORS: Record<SrsMethodology, string> = {
  Waterfall: "bg-blue-100 text-blue-700 border-blue-200",
  Agile:     "bg-green-100 text-green-700 border-green-200",
  Scrum:     "bg-emerald-100 text-emerald-700 border-emerald-200",
  Kanban:    "bg-purple-100 text-purple-700 border-purple-200",
  RUP:       "bg-orange-100 text-orange-700 border-orange-200",
  Spiral:    "bg-rose-100 text-rose-700 border-rose-200",
  Lean:      "bg-teal-100 text-teal-700 border-teal-200",
  Custom:    "bg-slate-100 text-slate-600 border-slate-200",
};

const STATUS_COLORS: Record<SrsStatus, string> = {
  Draft:    "bg-slate-100 text-slate-600",
  InReview: "bg-amber-100 text-amber-700",
  Approved: "bg-green-100 text-green-700",
  Archived: "bg-gray-100 text-gray-500",
};

const METHODOLOGIES: SrsMethodology[] = [
  "Waterfall", "Agile", "Scrum", "Kanban", "RUP", "Spiral", "Lean", "Custom",
];

const STATUSES: SrsStatus[] = ["Draft", "InReview", "Approved", "Archived"];

// ─── Toolbar Button ───────────────────────────────────────────────────────────

function ToolbarBtn({
  onClick,
  active = false,
  disabled = false,
  title,
  children,
  className,
}: {
  onClick:   () => void;
  active?:   boolean;
  disabled?: boolean;
  title:     string;
  children:  React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      disabled={disabled}
      title={title}
      className={cn(
        "w-7 h-7 flex items-center justify-center rounded text-sm transition-colors select-none",
        active
          ? "bg-primary-700 theme-fixed text-white"
          : "text-slate-600 hover:bg-slate-200 hover:text-slate-900",
        disabled && "opacity-40 cursor-not-allowed",
        className,
      )}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="w-px h-5 bg-slate-200 mx-0.5 flex-shrink-0" />;
}

// ─── Rich Text Toolbar ────────────────────────────────────────────────────────

function RichTextToolbar({ editor }: { editor: Editor | null }) {
  if (!editor) return null;

  const addLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url  = window.prompt("URL", prev ?? "https://");
    if (url === null) return;
    if (url === "") { editor.chain().focus().extendMarkRange("link").unsetLink().run(); return; }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const insertTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  return (
    <div className="flex-shrink-0 flex flex-wrap items-center gap-0.5 px-3 py-2 bg-white border-b border-slate-200">
      {/* Undo / Redo */}
      <ToolbarBtn onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo (⌘Z)">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M8 3a5 5 0 1 1-4.546 2.914.5.5 0 0 0-.908-.417A6 6 0 1 0 8 2z"/>
          <path d="M8 4.466V.534a.25.25 0 0 0-.41-.192L5.23 2.308a.25.25 0 0 0 0 .384l2.36 1.966A.25.25 0 0 0 8 4.466"/>
        </svg>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo (⌘⇧Z)">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2z"/>
          <path d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466"/>
        </svg>
      </ToolbarBtn>

      <ToolbarDivider />

      {/* Headings */}
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        active={editor.isActive("heading", { level: 1 })}
        title="Heading 1"
      >
        <span className="text-[11px] font-bold">H1</span>
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        active={editor.isActive("heading", { level: 2 })}
        title="Heading 2"
      >
        <span className="text-[11px] font-bold">H2</span>
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        active={editor.isActive("heading", { level: 3 })}
        title="Heading 3"
      >
        <span className="text-[11px] font-bold">H3</span>
      </ToolbarBtn>

      <ToolbarDivider />

      {/* Inline marks */}
      <ToolbarBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} title="Bold (⌘B)">
        <span className="text-[13px] font-black">B</span>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} title="Italic (⌘I)">
        <span className="text-[13px] italic font-semibold">I</span>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")} title="Underline (⌘U)">
        <span className="text-[13px] underline font-semibold">U</span>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")} title="Strikethrough">
        <span className="text-[13px] line-through font-semibold">S</span>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().toggleHighlight().run()} active={editor.isActive("highlight")} title="Highlight">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M12.854.146a.5.5 0 0 0-.707 0L10.5 1.793 14.207 5.5l1.647-1.647a.5.5 0 0 0 0-.708zm.646 6.061L9.793 2.5 3.293 9H3.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.207zm-7.468 7.468A.5.5 0 0 1 6 13.5V13h-.5a.5.5 0 0 1-.5-.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.5-.5V10h-.5a.499.499 0 0 1-.175-.032l-.179.178a.5.5 0 0 0-.11.168l-2 5a.5.5 0 0 0 .65.65l5-2a.5.5 0 0 0 .168-.11z"/>
        </svg>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive("code")} title="Inline code">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M10.478 1.647a.5.5 0 1 0-.956-.294l-4 13a.5.5 0 0 0 .956.294zM4.854 4.146a.5.5 0 0 1 0 .708L1.707 8l3.147 3.146a.5.5 0 0 1-.708.708l-3.5-3.5a.5.5 0 0 1 0-.708l3.5-3.5a.5.5 0 0 1 .708 0m6.292 0a.5.5 0 0 0 0 .708L14.293 8l-3.147 3.146a.5.5 0 0 0 .708.708l3.5-3.5a.5.5 0 0 0 0-.708l-3.5-3.5a.5.5 0 0 0-.708 0"/>
        </svg>
      </ToolbarBtn>

      <ToolbarDivider />

      {/* Text alignment */}
      <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign("left").run()} active={editor.isActive({ textAlign: "left" })} title="Align left">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path fillRule="evenodd" d="M2 12.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m0-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5"/>
        </svg>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign("center").run()} active={editor.isActive({ textAlign: "center" })} title="Align center">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path fillRule="evenodd" d="M4 12.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m-2-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m2-3a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m-2-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5"/>
        </svg>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().setTextAlign("right").run()} active={editor.isActive({ textAlign: "right" })} title="Align right">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path fillRule="evenodd" d="M6 12.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m-4-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m4-3a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m-4-3a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5"/>
        </svg>
      </ToolbarBtn>

      <ToolbarDivider />

      {/* Lists */}
      <ToolbarBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} title="Bullet list">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path fillRule="evenodd" d="M5 11.5a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5m-3 1a1 1 0 1 0 0-2 1 1 0 0 0 0 2m0 4a1 1 0 1 0 0-2 1 1 0 0 0 0 2m0 4a1 1 0 1 0 0-2 1 1 0 0 0 0 2"/>
        </svg>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} title="Numbered list">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path fillRule="evenodd" d="M5 11.5a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5"/>
          <path d="M1.713 11.865v-.474H2c.217 0 .363-.137.363-.317 0-.185-.158-.31-.361-.31-.223 0-.367.152-.373.31h-.59c.016-.467.373-.787.986-.787.588-.002.954.291.957.703a.595.595 0 0 1-.492.594v.033a.615.615 0 0 1 .569.631c.003.533-.502.8-1.051.8-.656 0-1-.37-1.008-.794h.582c.008.178.186.306.422.309.254 0 .424-.145.422-.35-.002-.195-.155-.348-.414-.348h-.3zm-.004-4.699h-.604v-.035c0-.408.295-.844.958-.844.583 0 .96.326.96.756 0 .389-.257.617-.476.848l-.537.572v.03h1.054V9H1.143v-.395l.957-.99c.138-.142.293-.304.293-.508 0-.18-.147-.32-.342-.32a.33.33 0 0 0-.342.338zM2.564 5h-.635V2.924h-.031l-.598.42v-.567l.629-.443h.635z"/>
        </svg>
      </ToolbarBtn>

      <ToolbarDivider />

      {/* Blockquote + Code block */}
      <ToolbarBtn onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")} title="Blockquote">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M12 12a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1h-1.388q0-.527.062-1.054.093-.558.31-.992t.559-.683q.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 9 7.558V11a1 1 0 0 0 1 1zm-6 0a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1H4.612q0-.527.062-1.054.094-.558.31-.992.217-.434.559-.683.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 3 7.558V11a1 1 0 0 0 1 1z"/>
        </svg>
      </ToolbarBtn>
      <ToolbarBtn onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive("codeBlock")} title="Code block">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M14 1a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1zM2 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2z"/>
          <path d="M6.854 4.646a.5.5 0 0 1 0 .708L4.207 8l2.647 2.646a.5.5 0 0 1-.708.708l-3-3a.5.5 0 0 1 0-.708l3-3a.5.5 0 0 1 .708 0m2.292 0a.5.5 0 0 0 0 .708L11.793 8l-2.647 2.646a.5.5 0 0 0 .708.708l3-3a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708 0"/>
        </svg>
      </ToolbarBtn>

      <ToolbarDivider />

      {/* Link */}
      <ToolbarBtn onClick={addLink} active={editor.isActive("link")} title="Insert / edit link">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M4.715 6.542 3.343 7.914a3 3 0 1 0 4.243 4.243l1.828-1.829A3 3 0 0 0 8.586 5.5L8 6.086a1 1 0 0 0-.154.199 2 2 0 0 1 .861 3.337L6.88 11.45a2 2 0 1 1-2.83-2.83l.793-.792a4 4 0 0 1-.128-1.287z"/>
          <path d="M6.586 4.672A3 3 0 0 0 7.414 9.5l.775-.776a2 2 0 0 1-.896-3.346L9.12 3.55a2 2 0 1 1 2.83 2.83l-.793.792c.112.42.155.855.128 1.287l1.372-1.372a3 3 0 1 0-4.243-4.243z"/>
        </svg>
      </ToolbarBtn>

      {/* Table */}
      <ToolbarBtn onClick={insertTable} active={editor.isActive("table")} title="Insert table (3×3)">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M0 2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm15 2h-4v3h4zm0 4h-4v3h4zm0 4h-4v3h3a1 1 0 0 0 1-1zm-5 3v-3H6v3zm-5 0v-3H1v2a1 1 0 0 0 1 1zm-4-4h4V8H1zm0-4h4V4H1zm5-3v3h4V4zm4 4H6v3h4z"/>
        </svg>
      </ToolbarBtn>

      <ToolbarDivider />

      {/* Horizontal rule */}
      <ToolbarBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Horizontal line">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M12 8a.5.5 0 0 1-.5.5H4.5a.5.5 0 0 1 0-1h7a.5.5 0 0 1 .5.5"/>
        </svg>
      </ToolbarBtn>

      {/* Clear formatting */}
      <ToolbarBtn onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()} title="Clear formatting">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
          <path d="M8.086 2.207a2 2 0 0 1 2.828 0l3.879 3.879a2 2 0 0 1 0 2.828l-5.5 5.5A2 2 0 0 1 7.879 15H5.12a2 2 0 0 1-1.414-.586l-2.5-2.5a2 2 0 0 1 0-2.828zm2.121.707a1 1 0 0 0-1.414 0L4.16 7.547l5.293 5.293 4.633-4.633a1 1 0 0 0 0-1.414zM8.746 13.547 3.453 8.254 1.914 9.793a1 1 0 0 0 0 1.414l2.5 2.5a1 1 0 0 0 .707.293H7.88a1 1 0 0 0 .707-.293z"/>
        </svg>
      </ToolbarBtn>
    </div>
  );
}

// ─── Section Editor (TipTap rich text) ───────────────────────────────────────

function SectionEditor({
  section,
  onSave,
  isSaving,
  canEdit,
}: {
  section:  SrsSection;
  onSave:   (title: string, content: string) => void;
  isSaving: boolean;
  /** False for a viewer who is not the author: the section is shown, not edited. */
  canEdit:  boolean;
}) {
  const [title,   setTitle]   = useState(section.title);
  const [isDirty, setIsDirty] = useState(false);

  const savedRef = useRef({ title: section.title, content: section.content });

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Start writing this section…" }),
      Link.configure({ openOnClick: false }),
      Highlight,
      TextStyle,
      Color,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: section.content || "",
    editable: canEdit,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      const dirty =
        title !== savedRef.current.title ||
        html  !== savedRef.current.content;
      setIsDirty(dirty);
    },
  });

  // Sync when switching sections
  useEffect(() => {
    setTitle(section.title);
    savedRef.current = { title: section.title, content: section.content };
    setIsDirty(false);
    if (editor) {
      editor.commands.setContent(section.content || "");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section.id]);

  useEffect(() => {
    editor?.setEditable(canEdit);
  }, [editor, canEdit]);

  // Track title-driven dirty
  useEffect(() => {
    if (!editor) return;
    const dirty =
      title   !== savedRef.current.title ||
      editor.getHTML() !== savedRef.current.content;
    setIsDirty(dirty);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title]);

  // Keyboard shortcut Ctrl/Cmd+S
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (canEdit && isDirty && editor) {
          const html = editor.getHTML();
          onSave(title, html);
          savedRef.current = { title, content: html };
          setIsDirty(false);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canEdit, isDirty, title, editor, onSave]);

  const handleSave = () => {
    if (!editor) return;
    const html = editor.getHTML();
    onSave(title, html);
    savedRef.current = { title, content: html };
    setIsDirty(false);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Section toolbar row */}
      <div className="flex-shrink-0 flex items-center gap-3 px-4 py-2.5 bg-white border-b border-slate-200">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          readOnly={!canEdit}
          placeholder="Section title…"
          className="flex-1 min-w-0 text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none border-b border-transparent focus:border-slate-300 pb-0.5 transition-colors bg-transparent"
        />

        {canEdit && isDirty && (
          <span className="text-xs text-amber-500 flex items-center gap-1 flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Unsaved
          </span>
        )}

        {canEdit && (
        <button
          onClick={handleSave}
          disabled={isSaving || !isDirty}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex-shrink-0",
            isDirty
              ? "bg-primary-600 theme-fixed hover:bg-primary-500 text-white"
              : "bg-slate-100 text-slate-400 cursor-not-allowed"
          )}
        >
          {isSaving ? <Spinner size="xs" className="text-white" /> : null}
          Save  <kbd className="text-[10px] opacity-60 ml-0.5">⌘S</kbd>
        </button>
        )}
      </div>

      {/* TipTap formatting toolbar */}
      {canEdit && <RichTextToolbar editor={editor} />}

      {/* Editor canvas */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-white tiptap-editor">
        <EditorContent
          editor={editor}
          className="h-full"
        />
      </div>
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
  const [templateId,  setTemplateId]  = useState<string>("");

  const { data: templates = [], isLoading: templatesLoading } = useSrsTemplates();

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate(
      title.trim(),
      methodology,
      useTemplate && templateId ? templateId : undefined,
      description.trim() || undefined,
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">New SRS Document</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100">
            <svg viewBox="0 0 16 16" className="w-4 h-4" fill="currentColor">
              <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Document title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Student Portal – SRS v1.0"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Description <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="Brief overview of this document…"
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
              <>
                {templatesLoading ? (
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
                        {t.methodology && (
                          <span className={cn("inline-block mt-1 px-1.5 py-0.5 text-[10px] font-semibold rounded-md border", METHODOLOGY_COLORS[t.methodology as SrsMethodology] ?? "bg-slate-100 text-slate-600")}>
                            {t.methodology}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-1 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || isCreating}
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

// ─── Document List Sidebar ────────────────────────────────────────────────────

function DocumentSidebar({
  documents,
  selectedId,
  onSelect,
  onNew,
  loading,
}: {
  documents:  SrsDocumentSummary[];
  selectedId: string | null;
  onSelect:   (id: string) => void;
  onNew:      () => void;
  loading:    boolean;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex-shrink-0 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Documents</p>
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
                  <div className="flex items-center gap-1.5 mt-1">
                    {d.methodology && (
                      <span className={cn(
                        "text-[10px] font-medium px-1.5 py-0.5 rounded-md border",
                        selectedId === d.id
                          ? "bg-white/20 text-white border-white/30"
                          : METHODOLOGY_COLORS[d.methodology] ?? "bg-slate-100 text-slate-500 border-slate-200"
                      )}>
                        {d.methodology}
                      </span>
                    )}
                    {d.status && (
                      <span className={cn(
                        "text-[10px] px-1.5 py-0.5 rounded-md",
                        selectedId === d.id ? "bg-white/15 text-white" : STATUS_COLORS[d.status] ?? "bg-slate-100 text-slate-500"
                      )}>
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

// ─── Section Navigator ────────────────────────────────────────────────────────

function SectionNavigator({
  sections,
  activeId,
  onSelect,
  onAdd,
  onDelete,
  isAdding,
  canEdit,
}: {
  sections:  SrsSection[];
  activeId:  string | null;
  onSelect:  (id: string) => void;
  onAdd:     () => void;
  onDelete:  (id: string) => void;
  isAdding:  boolean;
  canEdit:   boolean;
}) {
  return (
    <div className="h-full flex flex-col bg-slate-50 border-r border-slate-200">
      <div className="flex-shrink-0 px-3 py-2.5 border-b border-slate-200 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sections</span>
        {canEdit && (
        <button
          onClick={onAdd} disabled={isAdding} title="Add section"
          className="w-6 h-6 flex items-center justify-center rounded text-primary-600 hover:bg-primary-50 transition-colors disabled:opacity-50"
        >
          {isAdding
            ? <Spinner size="xs" className="text-primary-600" />
            : <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor"><path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/></svg>
          }
        </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {sections.length === 0 ? (
          <p className="px-3 py-4 text-[11px] text-slate-400 text-center">No sections yet.{canEdit && <><br/>Click + to add one.</>}</p>
        ) : (
          <ul className="py-1">
            {sections
              .slice()
              .sort((a, b) => a.orderIndex - b.orderIndex)
              .map((s, i) => (
                <li key={s.id} className="group relative">
                  <button
                    onClick={() => onSelect(s.id)}
                    className={cn(
                      "w-full text-left px-3 py-2 text-xs transition-colors",
                      activeId === s.id
                        ? "bg-primary-50 text-primary-700 font-semibold border-r-2 border-primary-500"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    <span className="text-[10px] text-slate-400 mr-1.5">{i + 1}.</span>
                    <span className="truncate">{s.title || "Untitled Section"}</span>
                    {s.isRequired && <span className="ml-1 text-red-400 text-[10px]">*</span>}
                  </button>
                  {canEdit && !s.isRequired && (
                    <button
                      onClick={() => onDelete(s.id)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 flex items-center justify-center rounded text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                      title="Delete section"
                    >
                      <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
                        <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z"/>
                      </svg>
                    </button>
                  )}
                </li>
              ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ─── Document Metadata Bar ────────────────────────────────────────────────────

function DocumentMetaBar({
  title,
  methodology,
  status,
  version,
  isPublished,
  onUpdate,
  onDelete,
  onExportPdf,
  onTogglePublish,
  isUpdating,
  isDeleting,
  isExporting,
  isTogglingPublish,
  canEdit,
}: {
  title:              string;
  methodology?:       SrsMethodology;
  status?:            SrsStatus;
  version?:           string;
  isPublished?:       boolean;
  onUpdate:           (field: "title" | "status" | "version", value: string) => void;
  onDelete:           () => void;
  onExportPdf:        () => void;
  onTogglePublish:    () => void;
  isUpdating:         boolean;
  isDeleting:         boolean;
  isExporting:        boolean;
  isTogglingPublish:  boolean;
  canEdit:            boolean;
}) {
  const user      = useAuthStore((s) => s.user);
  const isTeacher = user?.role === "Teacher" || user?.role === "SuperAdmin";
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleVal,     setTitleVal]     = useState(title);

  useEffect(() => { setTitleVal(title); }, [title]);

  return (
    <div className="flex-shrink-0 flex items-center gap-3 px-5 py-3 bg-white border-b border-slate-200 min-h-[52px]">
      {!canEdit ? (
        <h2 className="flex-1 min-w-0 text-base font-bold text-slate-900 truncate">{title}</h2>
      ) : editingTitle ? (
        <input
          autoFocus value={titleVal}
          onChange={(e) => setTitleVal(e.target.value)}
          onBlur={() => {
            setEditingTitle(false);
            if (titleVal.trim() && titleVal !== title) onUpdate("title", titleVal.trim());
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") { setTitleVal(title); setEditingTitle(false); }
          }}
          className="flex-1 min-w-0 text-base font-bold text-slate-900 focus:outline-none border-b-2 border-primary-400 bg-transparent"
        />
      ) : (
        <button
          onClick={() => setEditingTitle(true)}
          className="flex-1 min-w-0 text-left text-base font-bold text-slate-900 hover:text-primary-600 transition-colors truncate"
          title="Click to rename"
        >
          {title}
        </button>
      )}

      {methodology && (
        <span className={cn("flex-shrink-0 px-2 py-0.5 text-xs font-semibold rounded-md border", METHODOLOGY_COLORS[methodology])}>
          {methodology}
        </span>
      )}

      {canEdit ? (
        <>
          <select
            value={status ?? "Draft"}
            onChange={(e) => onUpdate("status", e.target.value)}
            className={cn("flex-shrink-0 px-2 py-1 text-xs font-medium rounded-lg border-0 focus:outline-none focus:ring-1 focus:ring-primary-400 cursor-pointer", STATUS_COLORS[status ?? "Draft"])}
          >
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <input
            type="text" value={version ?? ""}
            onChange={(e) => onUpdate("version", e.target.value)}
            placeholder="v1.0"
            className="w-16 px-2 py-1 text-xs text-slate-600 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-400 text-center"
          />
        </>
      ) : (
        <>
          <span className={cn("flex-shrink-0 px-2 py-1 text-xs font-medium rounded-lg", STATUS_COLORS[status ?? "Draft"])}>
            {status ?? "Draft"}
          </span>
          {version && <span className="flex-shrink-0 text-xs text-slate-500">{version}</span>}
          <ViewOnlyBadge what="document" />
        </>
      )}

      {isUpdating && <Spinner size="xs" className="text-primary-500 flex-shrink-0" />}

      {/* Publish toggle — the author, when a teacher or admin */}
      {isTeacher && canEdit && (
        <button
          onClick={onTogglePublish}
          disabled={isTogglingPublish}
          title={isPublished ? "Unpublish document" : "Publish to students"}
          className={cn(
            "flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-60",
            isPublished
              ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
          )}
        >
          {isTogglingPublish ? (
            <Spinner size="xs" className="text-current" />
          ) : (
            <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", isPublished ? "bg-emerald-500" : "bg-slate-400")} />
          )}
          {isPublished ? "Published" : "Unpublished"}
        </button>
      )}

      {/* Export PDF */}
      <button
        onClick={onExportPdf}
        disabled={isExporting}
        title="Export as PDF"
        className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-primary-700 theme-fixed hover:bg-primary-600 rounded-lg transition-colors disabled:opacity-60"
      >
        {isExporting ? (
          <Spinner size="xs" className="text-white" />
        ) : (
          <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
            <path d="M14 14V4.5L9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2M9.5 3A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z"/>
            <path d="M4.603 14.087a.8.8 0 0 1-.438-.42c-.195-.388-.13-.776.08-1.102.198-.307.526-.568.897-.787a7.7 7.7 0 0 1 1.482-.645 20 20 0 0 0 1.062-2.227 7.3 7.3 0 0 1-.43-1.295c-.086-.4-.119-.796-.046-1.136.075-.354.274-.672.65-.823.192-.077.4-.12.602-.077a.7.7 0 0 1 .477.365c.088.164.12.356.127.538.007.188-.012.396-.047.614-.084.51-.27 1.134-.52 1.794a10.954 10.954 0 0 0 .98 1.686 5.753 5.753 0 0 1 1.334.05c.364.066.734.195.96.465.12.144.193.32.2.518.007.192-.047.382-.138.563a1.04 1.04 0 0 1-.354.416.856.856 0 0 1-.51.138c-.331-.014-.654-.196-.933-.417a5.712 5.712 0 0 1-.911-1.006 13.998 13.998 0 0 0-1.554.315 13.87 13.87 0 0 1-.643 1.292c-.28.481-.65.893-1.125 1.037a.8.8 0 0 1-.432.03zm.353-5.927c-.073.333-.075.68-.015 1.019a7.878 7.878 0 0 0 1.09-2.043 7.61 7.61 0 0 0-.72-.37c-.258.272-.464.63-.355.394zm1.478 4.082a7.636 7.636 0 0 1 .573-.828 10.45 10.45 0 0 0-.812.199c.08.196.17.397.24.629zm1.893-2.88c.215.44.496.827.826 1.129a11.09 11.09 0 0 0 .52-2.252c-.24.127-.488.272-.727.447a7.51 7.51 0 0 0-.619.676zm2.613 2.032c.215.025.478.01.7-.072a.492.492 0 0 0 .175-.194.17.17 0 0 0-.006-.068c-.027-.1-.117-.204-.268-.27a1.4 1.4 0 0 0-.526-.055c.082.144.18.29.287.433-.17-.073-.337-.147-.362-.157z"/>
          </svg>
        )}
        Export PDF
      </button>

      {/* Delete */}
      {canEdit && (
      <button
        onClick={onDelete} disabled={isDeleting} title="Delete document"
        className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
      >
        {isDeleting ? (
          <Spinner size="xs" className="text-red-400" />
        ) : (
          <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
            <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
            <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z"/>
          </svg>
        )}
      </button>
      )}
    </div>
  );
}

// ─── PDF Export helper ────────────────────────────────────────────────────────

async function exportToPdf(
  docTitle:    string,
  methodology: string | undefined,
  status:      string | undefined,
  version:     string | undefined,
  sections:    SrsSection[],
) {
  // Lazy-load to avoid bloating initial bundle
  const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
    import("jspdf"),
    import("html2canvas"),
  ]);

  // Build a hidden snapshot element
  const container = document.createElement("div");
  container.className = "srs-pdf-snapshot";
  container.style.cssText =
    "position:fixed;left:-9999px;top:0;width:750px;background:#fff;padding:40px 48px;font-family:Lato,Arial,sans-serif;";

  // Cover / title block
  const meta = [methodology, status ? `Status: ${status}` : null, version ? `Version: ${version}` : null]
    .filter(Boolean).join("  ·  ");

  // Built with DOM calls, not an HTML string. The title and section titles are plain
  // text and are set as text; section bodies are HTML and go through the sanitizer.
  // Assembled as a string, a title or body containing markup ran in the page of whoever
  // exported the document — which may be a student exporting a published one.
  const header = document.createElement("div");
  header.style.cssText = "border-bottom:2px solid #d8d9c8;padding-bottom:20px;margin-bottom:28px;";

  const heading = document.createElement("h1");
  heading.style.cssText = "font-size:26px;font-weight:700;color:#0f172a;margin:0 0 6px;";
  heading.textContent = docTitle;
  header.appendChild(heading);

  if (meta) {
    const details = document.createElement("p");
    details.style.cssText = "font-size:12px;color:#64748b;margin:0;";
    details.textContent = meta;
    header.appendChild(details);
  }

  container.appendChild(header);

  // Each section as a block
  sections.forEach((s) => {
    const block = document.createElement("div");
    block.className = "srs-section-block";

    const sectionTitle = document.createElement("div");
    sectionTitle.className = "srs-section-title";
    sectionTitle.textContent = s.title;

    const body = document.createElement("div");
    body.appendChild(sanitizeHtml(s.content ?? ""));

    block.append(sectionTitle, body);
    container.appendChild(block);
  });

  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });

    const pdf      = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW    = pdf.internal.pageSize.getWidth();
    const pageH    = pdf.internal.pageSize.getHeight();
    const margin   = 0;
    const imgW     = pageW - margin * 2;
    const imgH     = (canvas.height * imgW) / canvas.width;

    let y = margin;
    let remainingH = imgH;

    // Slice across pages
    while (remainingH > 0) {
      const sliceH = Math.min(pageH - margin * 2, remainingH);
      const sliceCanvas = document.createElement("canvas");
      sliceCanvas.width  = canvas.width;
      sliceCanvas.height = (sliceH * canvas.width) / imgW;
      const ctx = sliceCanvas.getContext("2d")!;
      const srcY = ((imgH - remainingH) * canvas.width) / imgW;
      ctx.drawImage(canvas, 0, srcY, canvas.width, sliceCanvas.height, 0, 0, canvas.width, sliceCanvas.height);
      pdf.addImage(sliceCanvas.toDataURL("image/png"), "PNG", margin, y, imgW, sliceH);
      remainingH -= sliceH;
      if (remainingH > 0) { pdf.addPage(); y = margin; }
    }

    pdf.save(`${docTitle.replace(/\s+/g, "_")}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

// ─── Main SrsEditor ───────────────────────────────────────────────────────────

export function SrsEditor() {
  const { data: documents = [], isLoading: docsLoading } = useSrsDocuments();

  const [selectedDocId,   setSelectedDocId]   = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [newDocModalOpen, setNewDocModalOpen] = useState(false);
  const [isExporting,     setIsExporting]     = useState(false);
  const [localStatus,     setLocalStatus]     = useState<SrsStatus>("Draft");
  const [localVersion,    setLocalVersion]    = useState("");
  const [confirmDocOpen,  setConfirmDocOpen]  = useState(false);
  const [confirmSectionId, setConfirmSectionId] = useState<string | null>(null);

  const updateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: doc, isLoading: docLoading } = useSrsDocument(selectedDocId);

  // Someone else's published document opens view-only.
  const canEdit = useCanEdit(doc);

  const { mutate: createDoc,       isPending: isCreating          } = useCreateSrsDocument();
  const { mutate: updateDoc,       isPending: isUpdating          } = useUpdateSrsDocument(selectedDocId ?? "");
  const { mutate: deleteDoc,       isPending: isDeletingDoc        } = useDeleteSrsDocument();
  const { mutate: addSection,      isPending: isAdding            } = useAddSrsSection(selectedDocId ?? "");
  const { mutate: updateSection,   isPending: isSavingSection     } = useUpdateSrsSection(selectedDocId ?? "");
  const { mutate: deleteSection,   isPending: isDeletingSection   } = useDeleteSrsSection(selectedDocId ?? "");
  const { mutate: setVisibility,   isPending: isTogglingPublish   } = useSetSrsVisibility(selectedDocId ?? "");

  const sections = doc
    ? [...(doc.sections ?? [])].sort((a, b) => a.orderIndex - b.orderIndex)
    : [];

  const activeSection = sections.find((s) => s.id === activeSectionId) ?? sections[0] ?? null;

  // Sync doc meta into local state
  useEffect(() => {
    if (doc) {
      setLocalStatus(doc.status ?? "Draft");
      setLocalVersion(doc.version ?? "");
      if (!activeSectionId && sections.length > 0) {
        setActiveSectionId(sections[0].id);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc?.id]);

  useEffect(() => {
    if (sections.length > 0 && !activeSectionId) {
      setActiveSectionId(sections[0].id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections.length]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCreateDoc = useCallback(
    (title: string, methodology: SrsMethodology, templateId?: string, description?: string) => {
      createDoc(
        { title, methodology, templateId, description },
        {
          onSuccess: (newId) => {
            setNewDocModalOpen(false);
            setTimeout(() => setSelectedDocId(newId), 300);
          },
        }
      );
    },
    [createDoc]
  );

  const handleSelectDoc = (id: string) => {
    if (id === selectedDocId) return;
    setSelectedDocId(id);
    setActiveSectionId(null);
  };

  useOpenDocFromUrl(handleSelectDoc);

  const handleMetaUpdate = useCallback(
    (field: "title" | "status" | "version", value: string) => {
      if (!selectedDocId) return;
      if (field === "status")  setLocalStatus(value as SrsStatus);
      if (field === "version") setLocalVersion(value);

      if (updateTimerRef.current) clearTimeout(updateTimerRef.current);

      const doUpdate = () => {
        updateDoc({
          title:   field === "title"   ? value : doc?.title,
          status:  field === "status"  ? (value as SrsStatus) : localStatus,
          version: field === "version" ? value : localVersion,
        });
      };

      if (field === "version") {
        updateTimerRef.current = setTimeout(doUpdate, 1000);
      } else {
        doUpdate();
      }
    },
    [selectedDocId, doc, updateDoc, localStatus, localVersion]
  );

  const handleDeleteDoc = useCallback(() => {
    if (!selectedDocId) return;
    setConfirmDocOpen(true);
  }, [selectedDocId]);

  const handleExportPdf = useCallback(async () => {
    if (!doc) return;
    setIsExporting(true);
    try {
      await exportToPdf(doc.title, doc.methodology, localStatus, localVersion, sections);
    } catch {
      // Called from a click, so nothing else would report this.
      toast.error("Could not create the PDF. Please try again.");
    } finally {
      setIsExporting(false);
    }
  }, [doc, localStatus, localVersion, sections]);

  const handleAddSection = useCallback(() => {
    if (!selectedDocId) return;
    const nextOrder = sections.length + 1;
    addSection(
      { title: `Section ${nextOrder}`, content: "", orderIndex: nextOrder },
      { onSuccess: (newId) => { setActiveSectionId(newId); } }
    );
  }, [selectedDocId, sections.length, addSection]);

  const handleSaveSection = useCallback(
    (title: string, content: string) => {
      if (!activeSection) return;
      updateSection({ sectionId: activeSection.id, body: { title, content } });
    },
    [activeSection, updateSection]
  );

  const handleDeleteSection = useCallback(
    (sectionId: string) => {
      setConfirmSectionId(sectionId);
    },
    []
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex gap-4" style={{ height: "calc(100vh - 132px)" }}>

      {/* Document list sidebar */}
      <div className="w-56 flex-shrink-0 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
        <DocumentSidebar
          documents={documents}
          selectedId={selectedDocId}
          onSelect={handleSelectDoc}
          onNew={() => setNewDocModalOpen(true)}
          loading={docsLoading}
        />
      </div>

      {/* Main editor area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 rounded-xl border border-slate-200 overflow-hidden bg-white">

        {docLoading && selectedDocId ? (
          <div className="flex-1 flex items-center justify-center">
            <Spinner size="lg" className="text-primary-400" />
          </div>

        ) : doc ? (
          <>
            <DocumentMetaBar
              title={doc.title}
              methodology={doc.methodology}
              status={localStatus}
              version={localVersion}
              isPublished={doc.isPublished}
              onUpdate={handleMetaUpdate}
              onDelete={handleDeleteDoc}
              onExportPdf={handleExportPdf}
              onTogglePublish={() => setVisibility({ isPublished: !doc.isPublished })}
              isUpdating={isUpdating}
              isDeleting={isDeletingDoc}
              isExporting={isExporting}
              isTogglingPublish={isTogglingPublish}
              canEdit={canEdit}
            />

            <div className="flex flex-1 min-h-0">
              <div className="w-44 flex-shrink-0">
                <SectionNavigator
                  sections={sections}
                  activeId={activeSectionId}
                  onSelect={setActiveSectionId}
                  onAdd={handleAddSection}
                  onDelete={handleDeleteSection}
                  isAdding={isAdding}
                  canEdit={canEdit}
                />
              </div>

              <div className="flex-1 min-w-0 min-h-0">
                {activeSection ? (
                  <SectionEditor
                    key={activeSection.id}
                    section={activeSection}
                    onSave={handleSaveSection}
                    isSaving={isSavingSection}
                    canEdit={canEdit}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-8">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center">
                      <svg className="w-8 h-8 text-slate-300" viewBox="0 0 64 64" fill="none">
                        <rect x="8" y="8" width="48" height="48" rx="4" stroke="currentColor" strokeWidth="2"/>
                        <line x1="16" y1="20" x2="48" y2="20" stroke="currentColor" strokeWidth="2"/>
                        <line x1="16" y1="28" x2="48" y2="28" stroke="currentColor" strokeWidth="2"/>
                        <line x1="16" y1="36" x2="36" y2="36" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-500">No section selected</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {canEdit ? "Select a section or click + to add one." : "This document has no sections yet."}
                      </p>
                    </div>
                    {canEdit && (
                    <button
                      onClick={handleAddSection} disabled={isAdding}
                      className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary-600 theme-fixed hover:bg-primary-500 text-white rounded-lg transition-colors disabled:opacity-50"
                    >
                      {isAdding ? <Spinner size="xs" className="text-white" /> : null}
                      Add First Section
                    </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>

        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center px-8">
            <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center">
              <svg className="w-10 h-10 text-slate-300" viewBox="0 0 64 64" fill="none">
                <path d="M12 4h28l12 12v44H12V4z" stroke="currentColor" strokeWidth="2"/>
                <path d="M40 4v12h12" stroke="currentColor" strokeWidth="2"/>
                <line x1="20" y1="28" x2="44" y2="28" stroke="currentColor" strokeWidth="2"/>
                <line x1="20" y1="36" x2="44" y2="36" stroke="currentColor" strokeWidth="2"/>
                <line x1="20" y1="44" x2="34" y2="44" stroke="currentColor" strokeWidth="2"/>
              </svg>
            </div>
            <div>
              <p className="text-base font-bold text-slate-600">No document open</p>
              <p className="text-sm text-slate-400 mt-1 max-w-xs">
                Select an existing document from the sidebar, or create a new one to get started.
              </p>
            </div>
            <button
              onClick={() => setNewDocModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-primary-600 theme-fixed hover:bg-primary-500 text-white rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/>
              </svg>
              New SRS Document
            </button>
          </div>
        )}
      </div>

      <NewDocumentModal
        open={newDocModalOpen}
        onClose={() => setNewDocModalOpen(false)}
        onCreate={handleCreateDoc}
        isCreating={isCreating}
      />

      {/* Delete document confirmation */}
      <ConfirmDialog
        open={confirmDocOpen}
        onClose={() => setConfirmDocOpen(false)}
        onConfirm={() =>
          deleteDoc(selectedDocId!, {
            onSuccess: () => {
              setConfirmDocOpen(false);
              setSelectedDocId(null);
              setActiveSectionId(null);
            },
          })
        }
        loading={isDeletingDoc}
        title="Delete document?"
        message="This will permanently delete this document and all its sections. This action cannot be undone."
        confirmLabel="Delete Document"
      />

      {/* Delete section confirmation */}
      <ConfirmDialog
        open={confirmSectionId !== null}
        onClose={() => setConfirmSectionId(null)}
        onConfirm={() =>
          deleteSection(confirmSectionId!, {
            onSuccess: () => {
              if (activeSectionId === confirmSectionId) setActiveSectionId(null);
              setConfirmSectionId(null);
            },
          })
        }
        loading={isDeletingSection}
        title="Delete section?"
        message="This will permanently delete this section and its content. This action cannot be undone."
        confirmLabel="Delete Section"
      />
    </div>
  );
}
