import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";
import {
  ArrowDownIcon, ArrowUpIcon, PencilSquareIcon, TrashIcon,
} from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";

const control =
  "w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white " +
  "focus:outline-none focus:ring-2 focus:ring-primary-400";

export function Field({ label, hint, children, className }: {
  label: string; hint?: string; children: ReactNode; className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="block text-xs font-semibold text-slate-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block mt-1 text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(control, props.className)} />;
}

export function TextArea({ mono, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { mono?: boolean }) {
  return (
    <textarea
      {...props}
      spellCheck={mono ? false : props.spellCheck}
      className={cn(control, "resize-y", mono && "font-mono text-[12.5px] leading-5", props.className)}
    />
  );
}

export function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(control, props.className)} />;
}

export const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];
export const CHALLENGE_DIFFICULTIES = ["Easy", "Medium", "Hard"];

/** Small icon toolbar shown on every editable item in Teacher Mode. */
export function ItemToolbar({ onEdit, onDelete, onMoveUp, onMoveDown, className, dark }: {
  onEdit?: () => void;
  onDelete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  className?: string;
  dark?: boolean;
}) {
  const btn = cn(
    "p-1.5 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed",
    dark ? "text-slate-400 hover:text-white hover:bg-white/10" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100",
  );
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {(onMoveUp !== undefined || onMoveDown !== undefined) && (
        <>
          <button type="button" className={btn} onClick={onMoveUp} disabled={!onMoveUp} title="Move up" aria-label="Move up">
            <ArrowUpIcon className="w-3.5 h-3.5" />
          </button>
          <button type="button" className={btn} onClick={onMoveDown} disabled={!onMoveDown} title="Move down" aria-label="Move down">
            <ArrowDownIcon className="w-3.5 h-3.5" />
          </button>
        </>
      )}
      {onEdit && (
        <button type="button" className={btn} onClick={onEdit} title="Edit" aria-label="Edit">
          <PencilSquareIcon className="w-3.5 h-3.5" />
        </button>
      )}
      {onDelete && (
        <button type="button" className={cn(btn, "hover:text-red-500")} onClick={onDelete} title="Delete" aria-label="Delete">
          <TrashIcon className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/** Dashed "add" button used at the end of editable lists in Teacher Mode. */
export function AddButton({ children, onClick, className }: { children: ReactNode; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full rounded-xl border-2 border-dashed border-primary-300 bg-primary-50/60 px-4 py-3",
        "text-sm font-bold text-primary-700 hover:bg-primary-50 transition-colors",
        className,
      )}
    >
      + {children}
    </button>
  );
}

/** Splits text into trimmed, non-empty lines. */
export const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);
