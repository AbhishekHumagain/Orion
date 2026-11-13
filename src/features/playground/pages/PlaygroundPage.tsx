import { Link } from "react-router-dom";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { useAuthStore } from "@/store";
import { ROLES } from "@/lib/constants";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PLAYGROUND_CATEGORIES } from "../categories";
import { useAllLessons, useCompletedLessonIds } from "../hooks/usePlayground";

/**
 * Programming Concepts index — every subject, with how many lessons it has and
 * how far the user has got. This is where "Programming Concepts" links land when
 * they don't name a subject.
 */
export function PlaygroundPage() {
  const role    = useAuthStore((s) => s.user?.role);
  const isStaff = role === ROLES.TEACHER || role === ROLES.SUPER_ADMIN;

  const { data: lessons = [], isLoading, isError } = useAllLessons(isStaff);
  // Staff author lessons rather than work through them, so progress is a student figure.
  const { data: completed } = useCompletedLessonIds(!isStaff);

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Programming Concepts</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isStaff
            ? "Pick a subject to write, edit and publish its lessons."
            : "Pick a subject. Each lesson takes you from the concept to a quiz, with code you can run along the way."}
        </p>
      </div>

      {isError && (
        <p className="text-sm text-error">
          The lessons could not be loaded. The subjects below still open.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {PLAYGROUND_CATEGORIES.map((c) => {
          const inSubject = lessons.filter((l) => l.category === c.category);
          const drafts    = inSubject.filter((l) => !l.isPublished).length;
          const done      = inSubject.filter((l) => completed?.has(l.id)).length;

          return (
            <Link
              key={c.category}
              to={c.path}
              className="group flex flex-col rounded-xl border border-surface-border bg-white p-5 hover:border-primary-300 hover:shadow-card-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold text-slate-900 group-hover:text-primary-800 transition-colors">
                  {c.label}
                </h2>
                <ChevronRightIcon className="w-4 h-4 mt-1 flex-none text-slate-300 group-hover:text-primary-600 transition-colors" />
              </div>
              <p className="text-sm text-slate-500 mt-1 leading-relaxed flex-1">{c.description}</p>

              <div className="mt-4 pt-3 border-t border-surface-border">
                {isLoading ? (
                  <div className="h-4 w-24 bg-slate-200 rounded animate-pulse" />
                ) : inSubject.length === 0 ? (
                  <p className="text-xs text-slate-400">No lessons yet</p>
                ) : isStaff ? (
                  <p className="text-xs text-slate-500">
                    {inSubject.length} lesson{inSubject.length === 1 ? "" : "s"}
                    {drafts > 0 && <span className="text-amber-600 font-medium"> · {drafts} draft{drafts === 1 ? "" : "s"}</span>}
                  </p>
                ) : (
                  <div className="flex items-center gap-3">
                    <ProgressBar value={(done / inSubject.length) * 100} size="sm" className="flex-1" />
                    <span className="text-xs text-slate-500 flex-none tabular-nums">
                      {done} of {inSubject.length} done
                    </span>
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
