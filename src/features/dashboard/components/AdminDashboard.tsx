import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import {
  UsersIcon,
  UserGroupIcon,
  AcademicCapIcon,
  ShieldCheckIcon,
  DocumentDuplicateIcon,
  ArrowRightOnRectangleIcon,
  ChevronRightIcon,
  CodeBracketIcon,
  RectangleGroupIcon,
  DocumentTextIcon,
  RectangleStackIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "@/store";
import { ROUTES } from "@/lib/constants";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useDashboardStats, useActivities } from "@/features/admin/hooks/useAdmin";
import type { ActivityItem, ContentStat } from "@/types";
import { LoadError } from "@/components/shared/LoadError";
import { asButton } from "@/lib/a11y";

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, icon, color, bgColor, loading, onClick,
}: {
  label:    string;
  value:    string | number;
  sub?:     string;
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
      <div className="min-w-0">
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        {loading ? (
          <div className="h-7 w-12 bg-slate-200 rounded animate-pulse mt-1" />
        ) : (
          <p className="text-2xl font-bold text-slate-900 leading-tight">{value}</p>
        )}
        {sub && !loading && <p className="text-xs text-slate-400 mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  );
}

// ─── Feature → icon / colour mapping for the content breakdown ─────────────────

const FEATURE_META: Record<string, { icon: React.ReactNode; color: string; bg: string }> = {
  Playground: { icon: <CodeBracketIcon className="w-4 h-4" />,    color: "text-violet-700",  bg: "bg-violet-50" },
  Uml:        { icon: <RectangleGroupIcon className="w-4 h-4" />, color: "text-blue-700",    bg: "bg-blue-50" },
  Srs:        { icon: <DocumentTextIcon className="w-4 h-4" />,   color: "text-emerald-700", bg: "bg-emerald-50" },
  Wbs:        { icon: <RectangleStackIcon className="w-4 h-4" />, color: "text-indigo-700",  bg: "bg-indigo-50" },
};

function ContentRow({ stat }: { stat: ContentStat }) {
  const meta = FEATURE_META[stat.feature] ?? {
    icon: <DocumentDuplicateIcon className="w-4 h-4" />, color: "text-slate-600", bg: "bg-slate-100",
  };
  return (
    <div className="flex items-center gap-3 py-2.5">
      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0", meta.bg)}>
        <span className={meta.color}>{meta.icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-800">{stat.feature}</p>
        <p className="text-xs text-slate-400">
          {stat.teacherContent} teacher · {stat.studentContent} student
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold text-slate-900">{stat.total}</p>
        <p className="text-xs text-slate-400">{stat.published} published</p>
      </div>
    </div>
  );
}

// ─── Activity feed item ────────────────────────────────────────────────────────

const ACTION_VARIANT: Record<string, "success" | "info" | "default"> = {
  Created: "success",
  Updated: "info",
  Login:   "default",
};

function ActivityRow({ item }: { item: ActivityItem }) {
  const variant = ACTION_VARIANT[item.action] ?? "default";
  let when = "";
  try {
    when = formatDistanceToNow(new Date(item.timestamp), { addSuffix: true });
  } catch {
    when = "";
  }
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-surface-border last:border-0">
      <Badge variant={variant} size="sm" className="mt-0.5 flex-shrink-0">{item.action}</Badge>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-slate-800 truncate">{item.title}</p>
        <p className="text-xs text-slate-400">{item.feature}</p>
      </div>
      <span className="text-xs text-slate-400 flex-shrink-0 whitespace-nowrap">{when}</span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function AdminDashboard() {
  const user     = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const { data: stats, isLoading: loadingStats, isError: statsFailed } = useDashboardStats();
  const { data: feed,  isLoading: loadingFeed,  isError: feedFailed  } = useActivities(1, 12);

  const u = stats?.users;
  const c = stats?.contentTotals;
  const l = stats?.logins;
  const activities = feed?.data ?? [];

  return (
    <div className="space-y-6 pb-8">
      {(statsFailed || feedFailed) && <LoadError what="the dashboard" />}


      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 theme-fixed via-primary-900 to-primary-800 p-6 text-white">
        <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-white/5" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheckIcon className="w-5 h-5 text-primary-300" />
              <p className="text-primary-300 text-sm font-medium uppercase tracking-wider">Admin Console</p>
            </div>
            <h1 className="text-2xl font-bold mt-1">Welcome, {user?.firstName ?? "Admin"}</h1>
            <p className="text-primary-200 text-sm mt-1">
              Monitor activity and manage users across the platform.
            </p>
          </div>
          <div className="hidden sm:flex gap-2 flex-shrink-0">
            <button
              onClick={() => navigate(ROUTES.ADMIN_USERS)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/15 hover:bg-white/25 transition-colors border border-white/20"
            >
              Manage Users
            </button>
            <button
              onClick={() => navigate(ROUTES.ADMIN_CONTENT)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/15 hover:bg-white/25 transition-colors border border-white/20"
            >
              Moderate Content
            </button>
            <button
              onClick={() => navigate(ROUTES.ANALYTICS)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/15 hover:bg-white/25 transition-colors border border-white/20"
            >
              Analytics
            </button>
          </div>
        </div>
      </div>

      {/* ── User stats row ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Users"
          value={u?.total ?? 0}
          sub={`${u?.active ?? 0} active · ${u?.inactive ?? 0} inactive`}
          icon={<UsersIcon />}
          color="text-primary-800" bgColor="bg-primary-100"
          loading={loadingStats}
          onClick={() => navigate(ROUTES.ADMIN_USERS)}
        />
        <StatCard
          label="Students"
          value={u?.students ?? 0}
          icon={<AcademicCapIcon />}
          color="text-emerald-700" bgColor="bg-emerald-50"
          loading={loadingStats}
        />
        <StatCard
          label="Teachers"
          value={u?.teachers ?? 0}
          icon={<UserGroupIcon />}
          color="text-blue-700" bgColor="bg-blue-50"
          loading={loadingStats}
        />
        <StatCard
          label="Admins"
          value={u?.admins ?? 0}
          icon={<ShieldCheckIcon />}
          color="text-amber-700" bgColor="bg-amber-50"
          loading={loadingStats}
        />
      </div>

      {/* ── Content + Logins ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Content breakdown */}
        <Card variant="bordered" className="lg:col-span-2">
          <Card.Header>
            <Card.Title>Content by Feature</Card.Title>
            <div className="flex items-center gap-2">
              <Badge variant="default" size="md">
                {c?.total ?? 0} total · {c?.published ?? 0} published
              </Badge>
              <Button
                size="sm"
                variant="outline"
                rightIcon={<ChevronRightIcon className="w-3.5 h-3.5" />}
                onClick={() => navigate(ROUTES.ADMIN_CONTENT)}
              >
                Review
              </Button>
            </div>
          </Card.Header>
          {loadingStats ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : stats && stats.content.length > 0 ? (
            <div className="divide-y divide-surface-border">
              {stats.content.map((s) => <ContentRow key={s.feature} stat={s} />)}
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-6 text-center">No content yet.</p>
          )}
        </Card>

        {/* Login stats */}
        <Card variant="bordered">
          <Card.Header><Card.Title>Logins</Card.Title></Card.Header>
          {loadingStats ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-slate-100 rounded-lg animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-3">
              <LoginRow icon={<ClockIcon className="w-4 h-4" />}                color="text-primary-700" bg="bg-primary-50"  label="Last 24 hours" value={l?.last24Hours ?? 0} />
              <LoginRow icon={<ArrowRightOnRectangleIcon className="w-4 h-4" />} color="text-blue-700"    bg="bg-blue-50"     label="Last 7 days"   value={l?.last7Days ?? 0} />
              <div className="flex items-center justify-between pt-2 border-t border-surface-border text-sm">
                <span className="text-slate-500">Successful</span>
                <span className="font-semibold text-emerald-700">{l?.successful ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Failed</span>
                <span className="font-semibold text-red-600">{l?.failed ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Total attempts</span>
                <span className="font-semibold text-slate-900">{l?.totalAttempts ?? 0}</span>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ── Recent activity ──────────────────────────────────────────────── */}
      <Card variant="bordered">
        <Card.Header>
          <Card.Title>Recent Activity</Card.Title>
          <Button
            size="sm"
            variant="outline"
            rightIcon={<ChevronRightIcon className="w-3.5 h-3.5" />}
            onClick={() => navigate(ROUTES.ADMIN_USERS)}
          >
            Users
          </Button>
        </Card.Header>
        {loadingFeed ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />)}
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <ClockIcon className="w-9 h-9 text-slate-300 mb-3" />
            <p className="text-sm text-slate-500">No recent activity.</p>
          </div>
        ) : (
          <div>
            {activities.map((item, i) => <ActivityRow key={`${item.feature}-${item.timestamp}-${i}`} item={item} />)}
          </div>
        )}
      </Card>
    </div>
  );
}

function LoginRow({
  icon, color, bg, label, value,
}: { icon: React.ReactNode; color: string; bg: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0", bg)}>
        <span className={color}>{icon}</span>
      </div>
      <span className="flex-1 text-sm text-slate-600">{label}</span>
      <span className="text-lg font-bold text-slate-900">{value}</span>
    </div>
  );
}
