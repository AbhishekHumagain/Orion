import { useState, type ReactNode } from "react";
import {
  BookOpenIcon, CheckCircleIcon, ExclamationTriangleIcon, InformationCircleIcon,
  LightBulbIcon, ArrowsPointingOutIcon, PlayCircleIcon,
} from "@heroicons/react/24/outline";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import type { ContentBlock, ContentBlockDataMap } from "@/types";
import { Markdown } from "./Markdown";
import { PlantUmlImage } from "./PlantUmlImage";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns the YouTube video id for watch / youtu.be / embed / shorts URLs. */
export function youTubeId(url: string): string | null {
  const m = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

/** Table cells such as `class Dog:` or `self.name` read better in a monospace font. */
function looksLikeCode(cell: string): boolean {
  return /^(class |def |self\.|@\w|__\w+__)|^[\w.]+\(.*\):?$|^[\w.]+ = \S/.test(cell.trim());
}

function Card({ title, icon, children, className }: {
  title?: string | null; icon?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={cn("bg-white border border-surface-border rounded-xl p-4", className)}>
      {title && (
        <h3 className="flex items-center gap-2 mb-3 text-[15px] font-black text-slate-900">
          {icon}
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}

// ─── Block renderers ──────────────────────────────────────────────────────────

function DefinitionBlock({ data }: { data: ContentBlockDataMap["Definition"] }) {
  return (
    <section className="rounded-xl border border-surface-border border-l-4 border-l-primary-700 bg-gradient-to-r from-primary-50 to-white p-4">
      <p className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-widest text-primary-700">
        <BookOpenIcon className="w-3.5 h-3.5" /> Definition
      </p>
      <h3 className="mt-1.5 text-base font-black text-slate-900">{data.term}</h3>
      <Markdown className="mt-1 text-[14px]">{data.text}</Markdown>
    </section>
  );
}

function TableBlock({ title, data }: { title?: string | null; data: ContentBlockDataMap["Table"] }) {
  return (
    <Card title={title}>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px] border-separate border-spacing-0">
          <thead>
            <tr>
              {data.headers.map((h, i) => (
                <th key={i} className={cn(
                  "bg-surface-subtle px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-slate-600",
                  i === 0 && "rounded-tl-lg", i === data.headers.length - 1 && "rounded-tr-lg",
                )}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => (
                  <td key={c} className={cn(
                    "px-3 py-2 border-b border-surface-subtle align-top text-slate-700",
                    c === 0 && "font-semibold text-slate-900",
                  )}>
                    {c > 0 && looksLikeCode(cell)
                      ? <code className="px-1.5 py-0.5 rounded bg-surface-subtle text-primary-900 font-mono text-[12px]">{cell}</code>
                      : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Figure({ title, caption, children, enlarged }: {
  title?: string | null; caption?: string; children: ReactNode; enlarged?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Card title={title}>
      <div className="relative group rounded-lg bg-primary-50/60 p-3">
        {children}
        {enlarged && (
          <button
            onClick={() => setOpen(true)}
            className="absolute top-2 right-2 p-1.5 rounded-md bg-white/90 border border-surface-border text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity"
            aria-label="Enlarge"
          >
            <ArrowsPointingOutIcon className="w-4 h-4" />
          </button>
        )}
      </div>
      {caption && <p className="mt-2 text-xs text-slate-500">{caption}</p>}
      {enlarged && (
        <Modal open={open} onClose={() => setOpen(false)} title={title ?? undefined} size="full">
          <div className="max-h-[75vh] overflow-auto">{enlarged}</div>
        </Modal>
      )}
    </Card>
  );
}

function VideoBlock({ title, data }: { title?: string | null; data: ContentBlockDataMap["Video"] }) {
  const id = youTubeId(data.url);
  const isFile = /\.(mp4|webm|ogg)(\?|$)/i.test(data.url);
  return (
    <Card title={title} icon={<PlayCircleIcon className="w-5 h-5 text-primary-700" />}>
      <div className="aspect-video w-full overflow-hidden rounded-lg bg-slate-900 theme-fixed">
        {id ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}`}
            title={title ?? "Lesson video"}
            className="w-full h-full"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : isFile ? (
          <video src={data.url} controls className="w-full h-full" />
        ) : (
          <a href={data.url} target="_blank" rel="noreferrer"
             className="flex h-full items-center justify-center text-sm text-white underline">
            Open video
          </a>
        )}
      </div>
      {data.caption && <p className="mt-2 text-xs text-slate-500">{data.caption}</p>}
    </Card>
  );
}

const calloutStyles = {
  tip:     { box: "bg-green-50 border-green-200",  icon: <LightBulbIcon className="w-5 h-5 text-success flex-none" />,            label: "Tip" },
  warning: { box: "bg-amber-50 border-amber-200",  icon: <ExclamationTriangleIcon className="w-5 h-5 text-warning flex-none" />, label: "Common mistake" },
  info:    { box: "bg-blue-50 border-blue-200",    icon: <InformationCircleIcon className="w-5 h-5 text-info flex-none" />,      label: "Note" },
} as const;

function CalloutBlock({ title, data }: { title?: string | null; data: ContentBlockDataMap["Callout"] }) {
  const style = calloutStyles[data.variant] ?? calloutStyles.info;
  return (
    <section className={cn("flex gap-3 rounded-xl border p-4", style.box)}>
      {style.icon}
      <div>
        <p className="text-sm font-bold text-slate-900">{title || style.label}</p>
        <Markdown className="mt-0.5 text-[13px]">{data.text}</Markdown>
      </div>
    </section>
  );
}

function KeyPointsBlock({ title, data }: { title?: string | null; data: ContentBlockDataMap["KeyPoints"] }) {
  return (
    <Card title={title || "Key takeaways"}>
      <ul className="space-y-2">
        {data.items.map((item, i) => (
          <li key={i} className="flex gap-2 text-[13px]">
            <CheckCircleIcon className="w-[18px] h-[18px] flex-none text-success" />
            <Markdown className="text-[13px]">{item}</Markdown>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ─── Dispatcher ───────────────────────────────────────────────────────────────

export function ContentBlockView({ block }: { block: ContentBlock }) {
  switch (block.blockType) {
    case "Definition":
      return <DefinitionBlock data={block.data as ContentBlockDataMap["Definition"]} />;
    case "RichText": {
      const d = block.data as ContentBlockDataMap["RichText"];
      return <Card title={block.title}><Markdown>{d.markdown}</Markdown></Card>;
    }
    case "Table":
      return <TableBlock title={block.title} data={block.data as ContentBlockDataMap["Table"]} />;
    case "Image": {
      const d = block.data as ContentBlockDataMap["Image"];
      const img = <img src={d.url} alt={d.alt || d.caption || block.title || ""} className="mx-auto max-w-full h-auto" />;
      return <Figure title={block.title} caption={d.caption} enlarged={img}>{img}</Figure>;
    }
    case "Diagram": {
      const d = block.data as ContentBlockDataMap["Diagram"];
      const img = <PlantUmlImage source={d.plantUml} alt={d.caption || block.title || "UML diagram"} />;
      return <Figure title={block.title} caption={d.caption} enlarged={img}>{img}</Figure>;
    }
    case "Video":
      return <VideoBlock title={block.title} data={block.data as ContentBlockDataMap["Video"]} />;
    case "Callout":
      return <CalloutBlock title={block.title} data={block.data as ContentBlockDataMap["Callout"]} />;
    case "KeyPoints":
      return <KeyPointsBlock title={block.title} data={block.data as ContentBlockDataMap["KeyPoints"]} />;
    default:
      return null;
  }
}
