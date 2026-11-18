import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/utils";

export interface RunOutput {
  output:   string;
  error:    string | null;
  exitCode: number | null;
}

export const EMPTY_OUTPUT: RunOutput = { output: "", error: null, exitCode: null };

interface OutputPanelProps extends RunOutput {
  isRunning: boolean;
  hasRun:    boolean;
  title?:    string;
  onClear?:  () => void;
  emptyText?: string;
  /** Show the Completed / Error badge — off for the walkthrough's scripted output. */
  showStatus?: boolean;
}

/** Dark stdout / stderr panel shown under the playground editors. */
export function OutputPanel({
  output, error, exitCode, isRunning, hasRun, title = "Output", onClear, emptyText, showStatus = true,
}: OutputPanelProps) {
  const success = !error && (exitCode === null || exitCode === 0);

  return (
    <div className="bg-[#171814] theme-fixed text-sm">
      <div className="flex items-center justify-between px-4 py-1.5 border-b border-white/5">
        <span className="text-[10.5px] font-black uppercase tracking-widest text-slate-400">{title}</span>
        <div className="flex items-center gap-3 text-xs">
          {showStatus && hasRun && !isRunning && (
            <span className={cn("font-semibold", success ? "text-green-400" : "text-red-400")}>
              {success ? "● Completed" : "● Error"}{exitCode !== null && <span className="text-slate-500 font-normal"> · exit {exitCode}</span>}
            </span>
          )}
          {hasRun && onClear && (
            <button onClick={onClear} className="text-slate-500 hover:text-slate-300">Clear</button>
          )}
        </div>
      </div>

      {isRunning ? (
        <div className="flex items-center gap-2 px-4 py-3 text-slate-400">
          <Spinner size="sm" className="text-primary-400" /> Executing…
        </div>
      ) : !hasRun ? (
        <p className="px-4 py-3 italic text-slate-500">{emptyText ?? "Press ▶ Run to execute the code."}</p>
      ) : (
        <>
          {output && (
            <pre className="px-4 py-3 font-mono text-[13px] text-green-300 whitespace-pre-wrap break-words max-h-44 overflow-auto">{output}</pre>
          )}
          {error && (
            <pre className="px-4 py-3 font-mono text-[13px] text-red-400 whitespace-pre-wrap break-words max-h-40 overflow-auto bg-red-950/30">{error}</pre>
          )}
          {!output && !error && <p className="px-4 py-3 italic text-slate-500">No output produced.</p>}
        </>
      )}
    </div>
  );
}
