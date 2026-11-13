import { useMemo, useState, type ElementType } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BookOpenIcon,
  ChevronRightIcon,
  DocumentTextIcon,
  MagnifyingGlassIcon,
  PresentationChartBarIcon,
  RectangleStackIcon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "@/store";
import { ROLES, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/shared/EmptyState";
import { categoryLabel, lessonPath } from "@/features/playground/categories";
import { useAllLessons, useCompletedLessonIds } from "@/features/playground/hooks/usePlayground";
import { useSrsDocuments } from "@/features/sdlc/hooks/useSrs";
import { useUmlDiagrams } from "@/features/sdlc/hooks/useUml";
import { useWbsDocuments } from "@/features/sdlc/hooks/useWbs";

// ─── One row, whatever it came from ───────────────────────────────────────────

type Kind = "lesson" | "srs" | "uml" | "wbs";

interface LibraryItem {
  key:         string;
  kind:        Kind;
  title:       string;
  /** Second line: subject and length for a lesson, the description (if any) for a document. */
  detail:      string;
  isPublished: boolean;
  /** A teacher's document a student can read, as opposed to the student's own. */
  fromTeacher: boolean;
  completed:   boolean;
  to:          string;
}

const KINDS: Record<Kind, { label: string; plural: string; icon: ElementType; chip: string }> = {
  lesson: { label: "Lesson",       plural: "Lessons", icon: BookOpenIcon,             chip: "bg-primary-100 text-primary-800" },
  srs:    { label: "SRS document", plural: "SRS",     icon: DocumentTextIcon,         chip: "bg-emerald-50 text-emerald-700" },
  uml:    { label: "UML diagram",  plural: "UML",     icon: PresentationChartBarIcon, chip: "bg-blue-50 text-blue-700" },
  wbs:    { label: "WBS plan",     plural: "WBS",     icon: RectangleStackIcon,       chip: "bg-violet-50 text-violet-700" },
};

type SdlcDoc = { id: string; title: string; description?: string; isPublished?: boolean; isTeacherContent?: boolean };

/** A document opens inside its tool, which selects it from the `doc` parameter. */
function fromDocs(kind: Exclude<Kind, "lesson">, tool: string, docs: SdlcDoc[], isStaff: boolean): LibraryItem[] {
  return docs.map((d) => ({
    key:         `${kind}-${d.id}`,
    kind,
    title:       d.title,
    detail:      d.description?.trim() ?? "",
    isPublished: !!d.isPublished,
    fromTeacher: !isStaff && !!d.isTeacherContent,
    completed:   false,
    to:          `${tool}?doc=${d.id}`,
  }));
}

type KindFilter   = "all" | Kind;
type StatusFilter = "all" | "published" | "draft";

function FilterPills<T extends string>({ value, onChange, options, label }: {
  value:    T;
  onChange: (v: T) => void;
  options:  { value: T; label: string; count?: number }[];
  label:    string;
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1 bg-surface-subtle rounded-lg p-1 flex-wrap">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150",
            value === o.value ? "bg-white text-slate-800 shadow-card" : "text-slate-500 hover:text-slate-700",
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span className={cn(
              "ml-1.5 text-2xs px-1.5 py-0.5 rounded-full tabular-nums",
              value === o.value ? "bg-primary-100 text-primary-700" : "bg-slate-200 text-slate-500",
            )}>
              {o.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

/**
 * Content Library — the lessons and SDLC documents the signed-in user can open,
 * in one searchable list. Students see what is published to them plus their own
 * documents; teachers and admins also see drafts.
 */
export function ContentPage() {
  const role    = useAuthStore((s) => s.user?.role);
  const isStaff = role === ROLES.TEACHER || role === ROLES.SUPER_ADMIN;

  const lessons = useAllLessons(isStaff);
  const srs     = useSrsDocuments();
  const uml     = useUmlDiagrams();
  const wbs     = useWbsDocuments();
  const { data: completed } = useCompletedLessonIds(!isStaff);

  const [kind, setKind]     = useState<KindFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  // The query is kept in the URL so the header search box can link straight to results.
  const [params, setParams] = useSearchParams();
  const search    = params.get("q") ?? "";
  const setSearch = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set("q", value); else next.delete("q");
    setParams(next, { replace: true });
  };

  const isLoading = lessons.isLoading || srs.isLoading || uml.isLoading || wbs.isLoading;
  const failed    = [
    lessons.isError && "lessons",
    srs.isError && "SRS documents",
    uml.isError && "UML diagrams",
    wbs.isError && "WBS plans",
  ].filter(Boolean) as string[];

  const items = useMemo<LibraryItem[]>(() => [
    ...(lessons.data ?? []).map((l): LibraryItem => ({
      key:         `lesson-${l.id}`,
      kind:        "lesson",
      title:       l.title,
      detail:      `${categoryLabel(l.category)} · ${l.difficulty} · ${l.estimatedMinutes} min`,
      isPublished: l.isPublished,
      fromTeacher: false,
      completed:   !!completed?.has(l.id),
      to:          lessonPath(l.category, l.id),
    })),
    ...fromDocs("srs", ROUTES.SRS, srs.data ?? [], isStaff),
    ...fromDocs("uml", ROUTES.UML, uml.data ?? [], isStaff),
    ...fromDocs("wbs", ROUTES.WBS, wbs.data ?? [], isStaff),
  ], [lessons.data, srs.data, uml.data, wbs.data, completed, isStaff]);

  const q = search.trim().toLowerCase();
  // Search and status narrow every tab, so the tab counts are taken after them.
  const narrowed = items.filter((i) =>
    (status === "all" || (status === "published") === i.isPublished) &&
    (!q || [i.title, i.detail, KINDS[i.kind].label].some((text) => text.toLowerCase().includes(q))));
  const visible = kind === "all" ? narrowed : narrowed.filter((i) => i.kind === kind);

  const count = (k: Kind) => narrowed.filter((i) => i.kind === k).length;

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Content Library</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isStaff
            ? "Every lesson and SDLC document you can open, drafts included."
            : "Published lessons, documents your teachers have shared, and your own SDLC work."}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <FilterPills<KindFilter>
          label="Content type"
          value={kind}
          onChange={setKind}
          options={[
            { value: "all", label: "All", count: narrowed.length },
            ...(Object.keys(KINDS) as Kind[]).map((k) => ({ value: k, label: KINDS[k].plural, count: count(k) })),
          ]}
        />
        {isStaff && (
          <FilterPills<StatusFilter>
            label="Publishing status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all",       label: "Any status" },
              { value: "published", label: "Published" },
              { value: "draft",     label: "Draft" },
            ]}
          />
        )}
        <div className="w-full sm:w-64 sm:ml-auto">
          <Input
            aria-label="Search the library"
            placeholder="Search by title, subject or type…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAddon={<MagnifyingGlassIcon className="w-4 h-4" />}
          />
        </div>
      </div>

      {failed.length > 0 && (
        <p className="text-sm text-error">
          Could not load {failed.join(", ")}. The rest of the library is shown.
        </p>
      )}

      <Card variant="bordered" padding="none" className="overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-surface-border">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                <div className="w-9 h-9 rounded-lg bg-slate-200 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 bg-slate-200 rounded animate-pulse w-1/3" />
                  <div className="h-3 bg-slate-100 rounded animate-pulse w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<BookOpenIcon className="w-6 h-6" />}
            title={items.length === 0 ? "Nothing here yet" : "Nothing matches"}
            description={items.length === 0
              ? (isStaff
                  ? "Lessons and documents you create will be listed here."
                  : "Lessons appear here once a teacher publishes them.")
              : "Try a different search or filter."}
          />
        ) : (
          <ul className="divide-y divide-surface-border">
            {visible.map((item) => {
              const meta = KINDS[item.kind];
              const Icon = meta.icon;
              return (
                <li key={item.key}>
                  <Link
                    to={item.to}
                    className="group flex items-center gap-3 px-5 py-3.5 hover:bg-primary-50/40 transition-colors"
                  >
                    <span className={cn("w-9 h-9 rounded-lg flex items-center justify-center flex-none", meta.chip)}>
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-medium text-slate-800 truncate group-hover:text-primary-800 transition-colors">
                        {item.title}
                      </span>
                      <span className="block text-xs text-slate-500 truncate">
                        {item.kind === "lesson"
                          ? item.detail
                          : [meta.label, item.detail].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {isStaff ? (
                      <Badge variant={item.isPublished ? "success" : "warning"} size="sm">
                        {item.isPublished ? "Published" : "Draft"}
                      </Badge>
                    ) : item.completed ? (
                      <Badge variant="success" size="sm">Completed</Badge>
                    ) : item.fromTeacher ? (
                      <Badge variant="info" size="sm">From your teacher</Badge>
                    ) : item.kind !== "lesson" ? (
                      <Badge variant="default" size="sm">Yours</Badge>
                    ) : null}
                    <ChevronRightIcon className="w-4 h-4 flex-none text-slate-300 group-hover:text-primary-600 transition-colors" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
