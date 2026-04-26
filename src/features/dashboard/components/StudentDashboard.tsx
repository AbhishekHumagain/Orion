import { useNavigate } from "react-router-dom";
import {
  DocumentTextIcon,
  CodeBracketIcon,
  BookOpenIcon,
  ChevronRightIcon,
  ClipboardDocumentListIcon,
  PresentationChartBarIcon,
  CubeIcon,
  ArrowTopRightOnSquareIcon,
  RectangleStackIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "@/store";
import { ROUTES } from "@/lib/constants";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useDashboardContent } from "../hooks/useDashboardData";
import { useSrsDocuments } from "@/features/sdlc/hooks/useSrs";
import { useUmlDiagrams } from "@/features/sdlc/hooks/useUml";
import { useWbsDocuments } from "@/features/sdlc/hooks/useWbs";

// ─── Greeting helpers ─────────────────────────────────────────────────────────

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
  });
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  label, value, icon, color, bgColor, loading, onClick,
}: {
  label:    string;
  value:    string | number;
  icon:     React.ReactNode;
  color:    string;
  bgColor:  string;
  loading?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      className={cn(
        "bg-white border border-surface-border rounded-xl p-5 flex items-center gap-4",
        onClick && "cursor-pointer hover:shadow-card-md hover:-translate-y-0.5 transition-all duration-200"
      )}
      onClick={onClick}
    >
      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0", bgColor)}>
        <span className={cn("w-6 h-6", color)}>{icon}</span>
      </div>
      <div>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        {loading ? (
          <div className="h-7 w-10 bg-slate-200 rounded animate-pulse mt-1" />
        ) : (
          <p className="text-2xl font-bold text-slate-900">{value}</p>
        )}
      </div>
    </div>
  );
}

// ─── SDLC Tool card ───────────────────────────────────────────────────────────

function SdlcToolCard({
  label, icon, count, color, bg, recentName, route, loading,
}: {
  label:      string;
  icon:       React.ReactNode;
  count:      number;
  color:      string;
  bg:         string;
  recentName: string | null;
  route:      string;
  loading:    boolean;
}) {
  const navigate = useNavigate();
  return (
    <div
      className="group relative flex flex-col gap-3 p-5 rounded-xl border border-surface-border hover:border-primary-300 hover:shadow-card-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer bg-white overflow-hidden"
      onClick={() => navigate(route)}
    >
      <div className={cn("absolute -top-4 -right-4 w-20 h-20 rounded-full opacity-10", bg)} />
      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", bg)}>
        <span className={cn("w-5 h-5", color)}>{icon}</span>
      </div>
      <div>
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</p>
        {loading ? (
          <div className="h-8 w-8 bg-slate-200 rounded animate-pulse mt-1" />
        ) : (
          <p className="text-3xl font-bold text-slate-900">{count}</p>
        )}
        <p className="text-xs text-slate-400 mt-0.5">
          {count === 1 ? "document" : "documents"}
        </p>
      </div>
      {recentName && (
        <p className="text-xs text-slate-500 truncate border-t border-surface-border pt-2">
          Latest: <span className="font-medium text-slate-700">{recentName}</span>
        </p>
      )}
      <ArrowTopRightOnSquareIcon className="absolute bottom-4 right-4 w-4 h-4 text-slate-300 group-hover:text-primary-600 transition-colors" />
    </div>
  );
}

// ─── Playground card ──────────────────────────────────────────────────────────

function PlaygroundCard({
  label, description, route, icon, accent,
}: {
  label:       string;
  description: string;
  route:       string;
  icon:        React.ReactNode;
  accent:      string;
}) {
  const navigate = useNavigate();
  return (
    <div
      className="group p-4 rounded-xl border border-surface-border hover:border-primary-300 hover:shadow-card-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer bg-white"
      onClick={() => navigate(route)}
    >
      <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", accent)}>
        <span className="w-5 h-5 text-white">{icon}</span>
      </div>
      <p className="font-semibold text-slate-800 text-sm">{label}</p>
      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{description}</p>
      <div className="flex items-center gap-1 mt-3 text-xs font-medium text-primary-700 group-hover:gap-2 transition-all">
        Open <ChevronRightIcon className="w-3.5 h-3.5" />
      </div>
    </div>
  );
}

// ─── Content type icon ────────────────────────────────────────────────────────

function ContentTypeIcon({ type }: { type: string }) {
  const map: Record<string, React.ReactNode> = {
    lesson:        <BookOpenIcon className="w-3.5 h-3.5 text-blue-600" />,
    quiz:          <ClipboardDocumentListIcon className="w-3.5 h-3.5 text-amber-600" />,
    playground:    <CodeBracketIcon className="w-3.5 h-3.5 text-violet-600" />,
    "srs-builder": <DocumentTextIcon className="w-3.5 h-3.5 text-emerald-600" />,
    "uml-editor":  <PresentationChartBarIcon className="w-3.5 h-3.5 text-primary-700" />,
    "wbs-planner": <RectangleStackIcon className="w-3.5 h-3.5 text-indigo-600" />,
    reading:       <BookOpenIcon className="w-3.5 h-3.5 text-slate-600" />,
  };
  return <>{map[type] ?? <DocumentTextIcon className="w-3.5 h-3.5 text-slate-500" />}</>;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function StudentDashboard() {
  const user     = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const { data: content  = [], isLoading: loadingContent } = useDashboardContent();
  const { data: srsDocs  = [], isLoading: loadingSrs     } = useSrsDocuments();
  const { data: umlDiags = [], isLoading: loadingUml     } = useUmlDiagrams();
  const { data: wbsDocs  = [], isLoading: loadingWbs     } = useWbsDocuments();

  const sdlcTotal        = srsDocs.length + umlDiags.length + wbsDocs.length;
  const publishedContent = content.filter((c) => c.isPublished);

  const recentSrs = srsDocs.length  > 0 ? srsDocs[0].title  : null;
  const recentUml = umlDiags.length > 0 ? umlDiags[0].title : null;
  const recentWbs = wbsDocs.length  > 0 ? wbsDocs[0].title  : null;

  const sdlcLoading = loadingSrs || loadingUml || loadingWbs;

  return (
    <div className="space-y-6 pb-8">

      {/* ── Welcome hero ────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 p-6 text-white">
        <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-white/5" />
        <div className="absolute bottom-0 right-20 w-32 h-32 rounded-full bg-white/5" />

        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-primary-300 text-sm font-medium">{formatDate()}</p>
              <h1 className="text-2xl font-bold mt-1">
                {getGreeting()}, {user?.firstName}! 👋
              </h1>
              <p className="text-primary-200 text-sm mt-1">
                Continue your software engineering journey.
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-2 bg-white/10 rounded-xl px-4 py-2 flex-shrink-0">
              <SparklesIcon className="w-5 h-5 text-primary-200" />
              <div className="text-right">
                <p className="text-xs text-primary-300">My SDLC Docs</p>
                <p className="text-lg font-bold">{sdlcLoading ? "…" : sdlcTotal}</p>
              </div>
            </div>
          </div>

          {/* Quick-nav pills */}
          <div className="flex flex-wrap gap-2 mt-4">
            {[
              { label: "Content",    route: ROUTES.CONTENT },
              { label: "Playground", route: ROUTES.PLAYGROUND },
              { label: "SRS",        route: ROUTES.SRS },
              { label: "UML",        route: ROUTES.UML },
              { label: "WBS",        route: ROUTES.WBS },
              { label: "Chat",       route: ROUTES.CHAT },
            ].map(({ label, route }) => (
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
      </div>

      {/* ── Stats row ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="SRS Documents"
          value={loadingSrs ? "…" : srsDocs.length}
          icon={<DocumentTextIcon />}
          color="text-emerald-700"
          bgColor="bg-emerald-50"
          loading={loadingSrs}
          onClick={() => navigate(ROUTES.SRS)}
        />
        <StatCard
          label="UML Diagrams"
          value={loadingUml ? "…" : umlDiags.length}
          icon={<PresentationChartBarIcon />}
          color="text-blue-700"
          bgColor="bg-blue-50"
          loading={loadingUml}
          onClick={() => navigate(ROUTES.UML)}
        />
        <StatCard
          label="WBS Plans"
          value={loadingWbs ? "…" : wbsDocs.length}
          icon={<RectangleStackIcon />}
          color="text-violet-700"
          bgColor="bg-violet-50"
          loading={loadingWbs}
          onClick={() => navigate(ROUTES.WBS)}
        />
        <StatCard
          label="Content Available"
          value={loadingContent ? "…" : publishedContent.length}
          icon={<BookOpenIcon />}
          color="text-primary-800"
          bgColor="bg-primary-100"
          loading={loadingContent}
          onClick={() => navigate(ROUTES.CONTENT)}
        />
      </div>

      {/* ── SDLC Workspace ──────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900">SDLC Workspace</h3>
          {!sdlcLoading && (
            <span className="text-xs text-slate-500">{sdlcTotal} total document{sdlcTotal !== 1 ? "s" : ""}</span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SdlcToolCard
            label="SRS Builder"
            icon={<DocumentTextIcon />}
            count={srsDocs.length}
            color="text-emerald-700"
            bg="bg-emerald-50"
            recentName={recentSrs}
            route={ROUTES.SRS}
            loading={loadingSrs}
          />
          <SdlcToolCard
            label="UML Editor"
            icon={<PresentationChartBarIcon />}
            count={umlDiags.length}
            color="text-blue-700"
            bg="bg-blue-50"
            recentName={recentUml}
            route={ROUTES.UML}
            loading={loadingUml}
          />
          <SdlcToolCard
            label="WBS Planner"
            icon={<RectangleStackIcon />}
            count={wbsDocs.length}
            color="text-violet-700"
            bg="bg-violet-50"
            recentName={recentWbs}
            route={ROUTES.WBS}
            loading={loadingWbs}
          />
        </div>
      </div>

      {/* ── Content library preview ──────────────────────────────────────── */}
      <Card variant="bordered">
        <Card.Header>
          <Card.Title>Available Content</Card.Title>
          <Button size="sm" variant="outline" onClick={() => navigate(ROUTES.CONTENT)}>
            Browse all
          </Button>
        </Card.Header>

        {loadingContent ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-3 rounded-lg border border-surface-border space-y-2">
                <div className="h-3 bg-slate-200 rounded animate-pulse w-16" />
                <div className="h-4 bg-slate-200 rounded animate-pulse w-3/4" />
                <div className="h-3 bg-slate-200 rounded animate-pulse w-12" />
              </div>
            ))}
          </div>
        ) : publishedContent.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <BookOpenIcon className="w-9 h-9 text-slate-300 mb-3" />
            <p className="text-sm text-slate-500">No content has been published yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {publishedContent.slice(0, 6).map((item) => (
              <button
                key={item.id}
                className="group text-left p-3 rounded-lg border border-surface-border hover:border-primary-300 hover:bg-primary-50/30 transition-all duration-150"
                onClick={() => navigate(`/content/${item.id}`)}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <ContentTypeIcon type={item.type} />
                  <Badge variant="default" size="sm">
                    {item.type.replace(/-/g, " ")}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-slate-800 truncate group-hover:text-primary-800 transition-colors">
                  {item.title}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{item.estimatedMinutes} min</p>
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* ── Playground ───────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900">Playground</h3>
          <Button size="sm" variant="outline" onClick={() => navigate(ROUTES.PLAYGROUND)}>
            All topics
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <PlaygroundCard
            label="OOP Concepts"
            description="Practice classes, inheritance, polymorphism and encapsulation in Java."
            route={ROUTES.PLAYGROUND_OOP}
            icon={<CubeIcon />}
            accent="bg-primary-800"
          />
          <PlaygroundCard
            label="SOLID Principles"
            description="Explore single responsibility, open/closed, and more design rules."
            route={ROUTES.PLAYGROUND_SOLID}
            icon={<SparklesIcon />}
            accent="bg-teal-700"
          />
          <PlaygroundCard
            label="Design Patterns"
            description="Hands-on examples of Gang of Four patterns with live code execution."
            route={ROUTES.PLAYGROUND_PATTERNS}
            icon={<CodeBracketIcon />}
            accent="bg-violet-700"
          />
        </div>
      </div>

    </div>
  );
}
