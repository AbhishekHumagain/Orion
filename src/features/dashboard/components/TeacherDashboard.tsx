import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DocumentTextIcon,
  PresentationChartBarIcon,
  RectangleStackIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  EyeSlashIcon,
  FolderOpenIcon,
  ChartBarIcon,
  BookOpenIcon,
  CodeBracketIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";
import { useAuthStore } from "@/store";
import { useFeatures } from "@/hooks/useFeatures";
import { ROUTES } from "@/lib/constants";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useSrsDocuments } from "@/features/sdlc/hooks/useSrs";
import { useUmlDiagrams } from "@/features/sdlc/hooks/useUml";
import { useWbsDocuments } from "@/features/sdlc/hooks/useWbs";
import { LoadError } from "@/components/shared/LoadError";
import { asButton } from "@/lib/a11y";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function formatDate(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month:   "long",
    day:     "numeric",
    year:    "numeric",
  });
}

function formatRelative(dateStr?: string): string {
  if (!dateStr) return "";
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7)  return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, icon, colorText, colorBg, loading, onClick,
}: {
  label:     string;
  value:     string | number;
  sub?:      string;
  icon:      React.ReactNode;
  colorText: string;
  colorBg:   string;
  loading?:  boolean;
  onClick?:  () => void;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-white border border-surface-border rounded-xl p-5",
        onClick && "cursor-pointer hover:shadow-card-md hover:-translate-y-0.5 transition-all duration-200"
      )}
      {...asButton(onClick)}
    >
      <div className={cn("absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-10", colorBg)} />
      <div className="flex items-start justify-between gap-3 relative">
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</p>
          {loading ? (
            <div className="h-8 w-14 bg-slate-200 rounded animate-pulse mt-1.5" />
          ) : (
            <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
          )}
          {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
        </div>
        <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0", colorBg)}>
          <span className={cn("w-5 h-5", colorText)}>{icon}</span>
        </div>
      </div>
    </div>
  );
}

// ─── SDLC section card ───────────────────────────────────────────────────────

type SdlcItem = { id: string; title: string; isPublished?: boolean; updatedAt?: string };

function SdlcSectionCard({
  label, icon, items, route, loading, accent, bg,
}: {
  label:   string;
  icon:    React.ReactNode;
  items:   SdlcItem[];
  route:   string;
  loading: boolean;
  accent:  string;
  bg:      string;
}) {
  const navigate  = useNavigate();
  const published = items.filter((i) => i.isPublished).length;
  const drafts    = items.filter((i) => !i.isPublished).length;

  return (
    <Card className="flex flex-col gap-0 p-0 overflow-hidden">
      {/* Header */}
      <div className={cn("flex items-center justify-between gap-3 px-5 py-4 border-b border-surface-border", bg)}>
        <div className="flex items-center gap-3">
          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", accent)}>
            <span className="w-4 h-4 text-white">{icon}</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">{label}</p>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-xs text-green-600 flex items-center gap-1">
                <EyeIcon className="w-3 h-3" /> {published} published
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <EyeSlashIcon className="w-3 h-3" /> {drafts} draft
              </span>
            </div>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={() => navigate(route)}>
          Open
        </Button>
      </div>

      {/* Items */}
      <div className="px-5 py-3 flex-1">
        {loading ? (
          <div className="space-y-2 py-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-4 bg-slate-200 rounded animate-pulse" style={{ width: `${60 + i * 12}%` }} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-4 flex flex-col items-center text-center">
            <FolderOpenIcon className="w-7 h-7 text-slate-300 mb-2" />
            <p className="text-xs text-slate-500">No documents yet.</p>
            <button
              className="text-xs text-primary-700 hover:underline mt-1 font-medium"
              onClick={() => navigate(route)}
            >
              Create one →
            </button>
          </div>
        ) : (
          <div className="space-y-0.5">
            {items.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-2 group cursor-pointer"
                // ?doc= opens this document in the editor; without it the row landed on
                // an empty editor and the teacher had to find the document again.
                {...asButton(() => navigate(`${route}?doc=${item.id}`))}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {item.isPublished ? (
                    <CheckCircleSolid className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                  ) : (
                    <ClockIcon className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                  )}
                  <span className="text-sm text-slate-700 truncate group-hover:text-primary-800 transition-colors">
                    {item.title}
                  </span>
                </div>
                <span className="text-2xs text-slate-400 flex-shrink-0 ml-2">
                  {formatRelative(item.updatedAt)}
                </span>
              </div>
            ))}
            {items.length > 4 && (
              <button
                className="w-full text-xs text-primary-700 hover:text-primary-900 font-medium pt-2 hover:bg-primary-50 rounded transition-colors"
                onClick={() => navigate(route)}
              >
                + {items.length - 4} more
              </button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

// ─── Quick action button ─────────────────────────────────────────────────────

function QuickAction({ label, icon, onClick }: {
  label:   string;
  icon:    React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 p-4 rounded-xl border border-surface-border hover:border-primary-300 hover:bg-primary-50/50 hover:-translate-y-0.5 hover:shadow-card-md transition-all duration-200 group"
    >
      <div className="w-10 h-10 rounded-xl bg-primary-100 group-hover:bg-primary-200 flex items-center justify-center transition-colors">
        <span className="w-5 h-5 text-primary-800">{icon}</span>
      </div>
      <span className="text-xs font-medium text-slate-700 text-center leading-tight">{label}</span>
    </button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function TeacherDashboard() {
  const user     = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"all" | "published" | "draft">("all");
  // Anything belonging to a feature an administrator has switched off is left out.
  const { isEnabled } = useFeatures();

  const { data: srsDocs  = [], isLoading: loadingSrs, isError: srsFailed } = useSrsDocuments();
  const { data: umlDiags = [], isLoading: loadingUml, isError: umlFailed } = useUmlDiagrams();
  const { data: wbsDocs  = [], isLoading: loadingWbs, isError: wbsFailed } = useWbsDocuments();

  const sdlcLoading    = loadingSrs || loadingUml || loadingWbs;
  const totalSdlc      = srsDocs.length + umlDiags.length + wbsDocs.length;
  const publishedSdlc  = [...srsDocs, ...umlDiags, ...wbsDocs].filter((d) => d.isPublished).length;

  const filterItems = <T extends { isPublished?: boolean }>(arr: T[]) => {
    if (activeTab === "published") return arr.filter((i) => i.isPublished);
    if (activeTab === "draft")     return arr.filter((i) => !i.isPublished);
    return arr;
  };

  return (
    <div className="space-y-6 pb-8">
      {(srsFailed || umlFailed || wbsFailed) && <LoadError what="your dashboard" />}


      {/* ── Welcome hero ────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900 theme-fixed via-primary-800 to-primary-700 p-6 text-white">
        <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full bg-white/5" />
        <div className="absolute bottom-2 right-32 w-24 h-24 rounded-full bg-white/5" />

        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="text-primary-300 text-sm font-medium">{formatDate()}</p>
            <h1 className="text-2xl font-bold mt-1">
              {getGreeting()}, {user?.firstName}!
            </h1>
            <p className="text-primary-200 text-sm mt-1">
              Manage and publish your lessons and SDLC content for students.
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-3 flex-shrink-0">
            <div className="text-center bg-white/10 rounded-xl px-4 py-2">
              <p className="text-xs text-primary-300">Total Docs</p>
              <p className="text-xl font-bold">{sdlcLoading ? "…" : totalSdlc}</p>
            </div>
            <div className="text-center bg-white/10 rounded-xl px-4 py-2">
              <p className="text-xs text-primary-300">Published</p>
              <p className="text-xl font-bold">{sdlcLoading ? "…" : publishedSdlc}</p>
            </div>
          </div>
        </div>

        {/* Quick-nav pills */}
        <div className="flex flex-wrap gap-2 mt-4 relative">
          {[
            { label: "SRS Builder",  route: ROUTES.SRS, on: isEnabled("Srs") },
            { label: "UML Editor",   route: ROUTES.UML, on: isEnabled("Uml") },
            { label: "WBS Planner",  route: ROUTES.WBS, on: isEnabled("Wbs") },
            { label: "Programming Concepts", route: ROUTES.PLAYGROUND, on: isEnabled("Playground") },
            { label: "Content Library",      route: ROUTES.CONTENT,    on: true },
            { label: "Analytics",            route: ROUTES.ANALYTICS,  on: isEnabled("Playground") },
          ].filter((link) => link.on).map(({ label, route }) => (
            <button
              key={route}
              onClick={() => navigate(route)}
              className="px-3 py-1 rounded-full text-xs font-medium bg-white/15 hover:bg-white/25 transition-colors border border-white/20"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Stats row ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isEnabled("Srs") && (
        <StatCard
          label="SRS Documents"
          value={loadingSrs ? "…" : srsDocs.length}
          sub={`${srsDocs.filter((d) => d.isPublished).length} published`}
          icon={<DocumentTextIcon />}
          colorText="text-emerald-700"
          colorBg="bg-emerald-50"
          loading={loadingSrs}
          onClick={() => navigate(ROUTES.SRS)}
        />
        )}
        {isEnabled("Uml") && (
        <StatCard
          label="UML Diagrams"
          value={loadingUml ? "…" : umlDiags.length}
          sub={`${umlDiags.filter((d) => d.isPublished).length} published`}
          icon={<PresentationChartBarIcon />}
          colorText="text-blue-700"
          colorBg="bg-blue-50"
          loading={loadingUml}
          onClick={() => navigate(ROUTES.UML)}
        />
        )}
        {isEnabled("Wbs") && (
        <StatCard
          label="WBS Plans"
          value={loadingWbs ? "…" : wbsDocs.length}
          sub={`${wbsDocs.filter((d) => d.isPublished).length} published`}
          icon={<RectangleStackIcon />}
          colorText="text-violet-700"
          colorBg="bg-violet-50"
          loading={loadingWbs}
          onClick={() => navigate(ROUTES.WBS)}
        />
        )}
        <StatCard
          label="Total Published"
          value={sdlcLoading ? "…" : publishedSdlc}
          sub={`of ${totalSdlc} total`}
          icon={<CheckCircleIcon />}
          colorText="text-primary-800"
          colorBg="bg-primary-100"
          loading={sdlcLoading}
        />
      </div>

      {/* ── SDLC Content + Quick Actions ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Quick Actions */}
        <div className="flex flex-col gap-4">
          <h3 className="text-base font-semibold text-slate-900">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {isEnabled("Srs") && (
            <QuickAction
              label="New SRS Doc"
              icon={<DocumentTextIcon />}
              onClick={() => navigate(ROUTES.SRS)}
            />
            )}
            {isEnabled("Uml") && (
            <QuickAction
              label="New UML Diagram"
              icon={<PresentationChartBarIcon />}
              onClick={() => navigate(ROUTES.UML)}
            />
            )}
            {isEnabled("Wbs") && (
            <QuickAction
              label="New WBS Plan"
              icon={<RectangleStackIcon />}
              onClick={() => navigate(ROUTES.WBS)}
            />
            )}
            <QuickAction
              label="Content Library"
              icon={<BookOpenIcon />}
              onClick={() => navigate(ROUTES.CONTENT)}
            />
            {isEnabled("Playground") && (
            <QuickAction
              label="Programming Concepts"
              icon={<CodeBracketIcon />}
              onClick={() => navigate(ROUTES.PLAYGROUND)}
            />
            )}
            {isEnabled("Playground") && (
            <QuickAction
              label="Analytics"
              icon={<ChartBarIcon />}
              onClick={() => navigate(ROUTES.ANALYTICS)}
            />
            )}
          </div>

          {/* Publish summary */}
          {!sdlcLoading && totalSdlc > 0 && (
            <Card variant="flat" padding="sm">
              <p className="text-xs font-semibold text-slate-600 mb-3">Publishing Summary</p>
              {[
                { label: "SRS", total: srsDocs.length,  pub: srsDocs.filter((d)  => d.isPublished).length },
                { label: "UML", total: umlDiags.length, pub: umlDiags.filter((d) => d.isPublished).length },
                { label: "WBS", total: wbsDocs.length,  pub: wbsDocs.filter((d)  => d.isPublished).length },
              ].map(({ label, total, pub }) => (
                <div key={label} className="mb-2 last:mb-0">
                  <div className="flex justify-between mb-1">
                    <span className="text-xs text-slate-600">{label}</span>
                    <span className="text-xs text-slate-500">{pub}/{total}</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary-700 to-primary-500 transition-all duration-500"
                      style={{ width: total > 0 ? `${Math.round((pub / total) * 100)}%` : "0%" }}
                    />
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>

        {/* SDLC content (2/3 width) — tabs + 3 section cards */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* Tab bar */}
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">SDLC Content</h3>
            <div className="flex items-center gap-1 bg-surface-subtle rounded-lg p-1">
              {(["all", "published", "draft"] as const).map((tab) => {
                const count =
                  tab === "all"       ? totalSdlc :
                  tab === "published" ? publishedSdlc :
                  totalSdlc - publishedSdlc;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 capitalize",
                      activeTab === tab
                        ? "bg-white text-slate-800 shadow-card"
                        : "text-slate-500 hover:text-slate-700"
                    )}
                  >
                    {tab}
                    <span className={cn(
                      "ml-1.5 text-2xs px-1.5 py-0.5 rounded-full",
                      activeTab === tab
                        ? "bg-primary-100 text-primary-700"
                        : "bg-slate-200 text-slate-500"
                    )}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {isEnabled("Srs") && (
            <SdlcSectionCard
              label="SRS Documents"
              icon={<DocumentTextIcon />}
              items={filterItems(srsDocs)}
              route={ROUTES.SRS}
              loading={loadingSrs}
              accent="bg-emerald-600"
              bg="bg-emerald-50/60"
            />
            )}
            {isEnabled("Uml") && (
            <SdlcSectionCard
              label="UML Diagrams"
              icon={<PresentationChartBarIcon />}
              items={filterItems(umlDiags)}
              route={ROUTES.UML}
              loading={loadingUml}
              accent="bg-blue-600"
              bg="bg-blue-50/60"
            />
            )}
            {isEnabled("Wbs") && (
            <SdlcSectionCard
              label="WBS Plans"
              icon={<RectangleStackIcon />}
              items={filterItems(wbsDocs)}
              route={ROUTES.WBS}
              loading={loadingWbs}
              accent="bg-violet-600"
              bg="bg-violet-50/60"
            />
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
