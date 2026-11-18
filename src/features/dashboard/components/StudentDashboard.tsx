import { useNavigate } from "react-router-dom";
import {
  DocumentTextIcon,
  CodeBracketIcon,
  BookOpenIcon,
  ChevronRightIcon,
  PresentationChartBarIcon,
  CubeIcon,
  ArrowTopRightOnSquareIcon,
  RectangleStackIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "@/store";
import { useFeatures } from "@/hooks/useFeatures";
import { ROUTES } from "@/lib/constants";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { PLAYGROUND_CATEGORIES, categoryLabel, lessonPath } from "@/features/playground/categories";
import { useAllLessons, useCompletedLessonIds } from "@/features/playground/hooks/usePlayground";
import { useSrsDocuments } from "@/features/sdlc/hooks/useSrs";
import { useUmlDiagrams } from "@/features/sdlc/hooks/useUml";
import { useWbsDocuments } from "@/features/sdlc/hooks/useWbs";
import { LoadError } from "@/components/shared/LoadError";
import { asButton } from "@/lib/a11y";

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
      {...asButton(onClick)}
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
      {...asButton(() => navigate(route))}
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
      {...asButton(() => navigate(route))}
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

// The three subjects featured on the dashboard; the rest are one click away on the index.
const FEATURED_SUBJECTS: { icon: React.ReactNode; accent: string }[] = [
  { icon: <CubeIcon />,        accent: "bg-primary-800" },
  { icon: <SparklesIcon />,    accent: "bg-teal-700" },
  { icon: <CodeBracketIcon />, accent: "bg-violet-700" },
];

// ─── Main component ───────────────────────────────────────────────────────────

export function StudentDashboard() {
  const user     = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  // Anything belonging to a feature an administrator has switched off is left out.
  const { isEnabled } = useFeatures();

  // Students only ever receive published lessons.
  const { data: lessons  = [], isLoading: loadingLessons, isError: lessonsFailed } = useAllLessons(false);
  const { data: completed } = useCompletedLessonIds(true);
  const { data: srsDocs  = [], isLoading: loadingSrs,     isError: srsFailed } = useSrsDocuments();
  const { data: umlDiags = [], isLoading: loadingUml,     isError: umlFailed } = useUmlDiagrams();
  const { data: wbsDocs  = [], isLoading: loadingWbs,     isError: wbsFailed } = useWbsDocuments();

  const sdlcTotal        = srsDocs.length + umlDiags.length + wbsDocs.length;
  // Lessons still to do come first, so the list always offers a next step.
  const nextLessons      = [...lessons]
    .sort((a, b) => Number(!!completed?.has(a.id)) - Number(!!completed?.has(b.id)))
    .slice(0, 6);

  const recentSrs = srsDocs.length  > 0 ? srsDocs[0].title  : null;
  const recentUml = umlDiags.length > 0 ? umlDiags[0].title : null;
  const recentWbs = wbsDocs.length  > 0 ? wbsDocs[0].title  : null;

  const sdlcLoading = loadingSrs || loadingUml || loadingWbs;

  return (
    <div className="space-y-6 pb-8">
      {(lessonsFailed || srsFailed || umlFailed || wbsFailed) && <LoadError what="your dashboard" />}


      {/* ── Welcome hero ────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900 theme-fixed via-primary-800 to-primary-700 p-6 text-white">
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
              { label: "Programming Concepts", route: ROUTES.PLAYGROUND, on: isEnabled("Playground") },
              { label: "Content Library",      route: ROUTES.CONTENT,    on: true },
              { label: "SRS",        route: ROUTES.SRS, on: isEnabled("Srs") },
              { label: "UML",        route: ROUTES.UML, on: isEnabled("Uml") },
              { label: "WBS",        route: ROUTES.WBS, on: isEnabled("Wbs") },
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
      </div>

      {/* ── Stats row ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isEnabled("Srs") && (
        <StatCard
          label="SRS Documents"
          value={loadingSrs ? "…" : srsDocs.length}
          icon={<DocumentTextIcon />}
          color="text-emerald-700"
          bgColor="bg-emerald-50"
          loading={loadingSrs}
          onClick={() => navigate(ROUTES.SRS)}
        />
        )}
        {isEnabled("Uml") && (
        <StatCard
          label="UML Diagrams"
          value={loadingUml ? "…" : umlDiags.length}
          icon={<PresentationChartBarIcon />}
          color="text-blue-700"
          bgColor="bg-blue-50"
          loading={loadingUml}
          onClick={() => navigate(ROUTES.UML)}
        />
        )}
        {isEnabled("Wbs") && (
        <StatCard
          label="WBS Plans"
          value={loadingWbs ? "…" : wbsDocs.length}
          icon={<RectangleStackIcon />}
          color="text-violet-700"
          bgColor="bg-violet-50"
          loading={loadingWbs}
          onClick={() => navigate(ROUTES.WBS)}
        />
        )}
        {isEnabled("Playground") && (
        <StatCard
          label="Lessons Available"
          value={loadingLessons ? "…" : lessons.length}
          icon={<BookOpenIcon />}
          color="text-primary-800"
          bgColor="bg-primary-100"
          loading={loadingLessons}
          onClick={() => navigate(ROUTES.PLAYGROUND)}
        />
        )}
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
          {isEnabled("Srs") && (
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
          )}
          {isEnabled("Uml") && (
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
          )}
          {isEnabled("Wbs") && (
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
          )}
        </div>
      </div>

      {/* ── Lessons preview ──────────────────────────────────────────────── */}
      <Card variant="bordered">
        <Card.Header>
          <Card.Title>Lessons for You</Card.Title>
          <Button size="sm" variant="outline" onClick={() => navigate(ROUTES.CONTENT)}>
            Browse all
          </Button>
        </Card.Header>

        {loadingLessons ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-3 rounded-lg border border-surface-border space-y-2">
                <div className="h-3 bg-slate-200 rounded animate-pulse w-16" />
                <div className="h-4 bg-slate-200 rounded animate-pulse w-3/4" />
                <div className="h-3 bg-slate-200 rounded animate-pulse w-12" />
              </div>
            ))}
          </div>
        ) : nextLessons.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <BookOpenIcon className="w-9 h-9 text-slate-300 mb-3" />
            <p className="text-sm text-slate-500">No lessons have been published yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {nextLessons.map((lesson) => (
              <button
                key={lesson.id}
                className="group text-left p-3 rounded-lg border border-surface-border hover:border-primary-300 hover:bg-primary-50/30 transition-all duration-150"
                onClick={() => navigate(lessonPath(lesson.category, lesson.id))}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <BookOpenIcon className="w-3.5 h-3.5 text-primary-700" />
                  <Badge variant="default" size="sm">{categoryLabel(lesson.category)}</Badge>
                  {completed?.has(lesson.id) && <Badge variant="success" size="sm">Completed</Badge>}
                </div>
                <p className="text-sm font-medium text-slate-800 truncate group-hover:text-primary-800 transition-colors">
                  {lesson.title}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lesson.difficulty} · {lesson.estimatedMinutes} min
                </p>
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* ── Playground ───────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900">Programming Concepts</h3>
          <Button size="sm" variant="outline" onClick={() => navigate(ROUTES.PLAYGROUND)}>
            All {PLAYGROUND_CATEGORIES.length} subjects
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {PLAYGROUND_CATEGORIES.slice(0, FEATURED_SUBJECTS.length).map((c, i) => (
            <PlaygroundCard
              key={c.category}
              label={c.label}
              description={c.description}
              route={c.path}
              icon={FEATURED_SUBJECTS[i].icon}
              accent={FEATURED_SUBJECTS[i].accent}
            />
          ))}
        </div>
      </div>

    </div>
  );
}
