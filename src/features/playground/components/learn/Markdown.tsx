import ReactMarkdown, { type Components } from "react-markdown";
import { cn } from "@/lib/utils";

const components: Components = {
  p:      ({ children }) => <p className="leading-relaxed [&:not(:first-child)]:mt-3">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
  em:     ({ children }) => <em className="italic">{children}</em>,
  a:      ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-info underline underline-offset-2">
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="mt-2 ml-5 list-disc space-y-1">{children}</ul>,
  ol: ({ children }) => <ol className="mt-2 ml-5 list-decimal space-y-1">{children}</ol>,
  pre: ({ children }) => (
    <pre className="mt-3 rounded-lg bg-[#1e1f1c] theme-fixed px-4 py-3 text-[13px] leading-6 text-slate-100 overflow-x-auto font-mono">
      {children}
    </pre>
  ),
  code: ({ children, className }) =>
    // Fenced blocks carry a language-* class (or contain newlines); inline code does not.
    className || String(children).includes("\n") ? (
      <code className="font-mono">{children}</code>
    ) : (
      <code className="px-1.5 py-0.5 rounded bg-surface-subtle text-primary-900 font-mono text-[0.85em]">
        {children}
      </code>
    ),
};

/** Renders teacher-authored markdown with the playground's typography. */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("text-sm text-slate-700", className)}>
      <ReactMarkdown components={components}>{children}</ReactMarkdown>
    </div>
  );
}
