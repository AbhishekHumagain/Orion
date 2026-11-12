import { useMemo } from "react";
import { Link } from "react-router-dom";
import type { AxiosError } from "axios";
import { ChartBarIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { PLAYGROUND_CATEGORIES, categoryLabel, lessonPath } from "@/features/playground/categories";
import { usePlaygroundAnalytics } from "@/features/playground/hooks/usePlayground";

/** "63%", or a dash when there is nothing to take a share of. */
function share(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—";
}

function Tile({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <div className="bg-white border border-surface-border rounded-xl p-5">
      <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-3xl font-bold text-slate-900 mt-1 tabular-nums">{value}</p>
      <p className="text-xs text-slate-500 mt-0.5">{note}</p>
    </div>
  );
}

/** A share of a whole as a bar, with the figures written beside it. */
function Meter({ part, whole }: { part: number; whole: number }) {
  const pct = whole > 0 ? (part / whole) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full rounded-full bg-primary-600" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-24 flex-none text-right text-xs text-slate-600 tabular-nums">
        {part} of {whole}
      </span>
    </div>
  );
}

/**
 * Analytics — how students are getting on with Programming Concepts. Figures
 * come from saved lesson progress; teachers' and admins' own progress is left
 * out by the API.
 */
export function AnalyticsPage() {
  const { data, isLoading, isError, error } = usePlaygroundAnalytics();

  const subjects = useMemo(() => PLAYGROUND_CATEGORIES
    .map((c) => {
      const rows = (data?.lessons ?? []).filter((l) => l.category === c.category);
      return {
        ...c,
        started:   rows.reduce((n, l) => n + l.started, 0),
        completed: rows.reduce((n, l) => n + l.completed, 0),
      };
    })
    .filter((s) => s.started > 0)
    .sort((a, b) => b.started - a.started), [data]);

  // Lessons nobody has opened would only pad the table with zeros.
  const lessons = useMemo(() => (data?.lessons ?? [])
    .filter((l) => l.started > 0)
    .sort((a, b) => b.started - a.started || a.title.localeCompare(b.title)), [data]);

  const unopened = (data?.lessons ?? []).filter((l) => l.isPublished && l.started === 0).length;

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Analytics</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          How students are getting on with Programming Concepts. Your own previews are not counted.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 rounded-xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : isError || !data ? (
        <Card variant="bordered">
          <EmptyState
            icon={<ChartBarIcon className="w-6 h-6" />}
            title="Analytics could not be loaded"
            description={(error as AxiosError | null)?.response?.status === 404
              ? "This server does not have the analytics endpoint yet. It ships with the next API release."
              : "Something went wrong fetching the figures. Reload the page to try again."}
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Tile
              label="Active students"
              value={data.learners}
              note="have opened at least one lesson"
            />
            <Tile
              label="Lessons started"
              value={data.lessonsStarted}
              note="counted once per student and lesson"
            />
            <Tile
              label="Completion rate"
              value={share(data.lessonsCompleted, data.lessonsStarted)}
              note={`${data.lessonsCompleted} of ${data.lessonsStarted} started lessons finished`}
            />
            <Tile
              label="Quiz accuracy"
              value={share(data.quizCorrect, data.quizAnswers)}
              note={`${data.quizCorrect} of ${data.quizAnswers} answers correct`}
            />
          </div>

          {lessons.length === 0 ? (
            <Card variant="bordered">
              <EmptyState
                icon={<ChartBarIcon className="w-6 h-6" />}
                title="No student activity yet"
                description="Figures appear here once students start opening published lessons."
              />
            </Card>
          ) : (
            <>
              <Card variant="bordered">
                <Card.Header>
                  <div>
                    <Card.Title>Completion by subject</Card.Title>
                    <p className="text-xs text-slate-500 mt-0.5">Lessons finished, out of lessons started</p>
                  </div>
                </Card.Header>
                <div className="space-y-3">
                  {subjects.map((s) => (
                    <div key={s.category} className="grid grid-cols-1 sm:grid-cols-[12rem_1fr] sm:items-center gap-1 sm:gap-4">
                      <Link to={s.path} className="text-sm text-slate-700 hover:text-primary-800 hover:underline truncate">
                        {s.label}
                      </Link>
                      <Meter part={s.completed} whole={s.started} />
                    </div>
                  ))}
                </div>
              </Card>

              <Card variant="bordered" padding="none" className="overflow-hidden">
                <div className="px-5 pt-5 pb-3">
                  <Card.Title>By lesson</Card.Title>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Most-opened first.
                    {unopened > 0 && ` ${unopened} published lesson${unopened === 1 ? " has" : "s have"} not been opened by any student.`}
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-500 border-y border-surface-border bg-surface-muted">
                        <th scope="col" className="px-5 py-2.5 font-medium">Lesson</th>
                        <th scope="col" className="px-3 py-2.5 font-medium">Subject</th>
                        <th scope="col" className="px-3 py-2.5 font-medium text-right">Started</th>
                        <th scope="col" className="px-3 py-2.5 font-medium text-right">Completed</th>
                        <th scope="col" className="px-5 py-2.5 font-medium text-right">Quiz accuracy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-border">
                      {lessons.map((l) => (
                        <tr key={l.lessonId}>
                          <td className="px-5 py-2.5">
                            <Link to={lessonPath(l.category, l.lessonId)} className="font-medium text-slate-800 hover:text-primary-800 hover:underline">
                              {l.title}
                            </Link>
                            {!l.isPublished && <Badge variant="warning" size="sm" className="ml-2">Draft</Badge>}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{categoryLabel(l.category)}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-800">{l.started}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-800">
                            {l.completed} <span className="text-slate-400">({share(l.completed, l.started)})</span>
                          </td>
                          <td className="px-5 py-2.5 text-right tabular-nums text-slate-800">
                            {share(l.quizCorrect, l.quizAnswers)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
