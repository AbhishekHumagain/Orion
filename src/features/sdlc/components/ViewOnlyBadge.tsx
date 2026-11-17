import { cn } from "@/lib/utils";

/** Shown in an editor's toolbar in place of the controls the viewer is not allowed to use. */
export function ViewOnlyBadge({ what, dark = false }: { what: string; dark?: boolean }) {
  return (
    <span
      title={`Only the author can change this ${what}.`}
      className={cn(
        "flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border",
        dark
          ? "bg-slate-700 border-slate-600 text-slate-300"
          : "bg-slate-50 border-slate-200 text-slate-500",
      )}
    >
      <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M16 8s-3-5.5-8-5.5S0 8 0 8s3 5.5 8 5.5S16 8 16 8M1.173 8a13 13 0 0 1 1.66-2.043C4.12 4.668 5.88 3.5 8 3.5s3.879 1.168 5.168 2.457A13 13 0 0 1 14.828 8q-.086.13-.195.288c-.335.48-.83 1.12-1.465 1.755C11.879 11.332 10.119 12.5 8 12.5s-3.879-1.168-5.168-2.457A13 13 0 0 1 1.172 8z" />
        <path d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M4.5 8a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0" />
      </svg>
      View only
    </span>
  );
}
