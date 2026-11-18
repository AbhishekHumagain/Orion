import { NavLink, useSearchParams } from "react-router-dom";
import { CheckIcon } from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import { ROLES } from "@/lib/constants";
import { useLessons } from "@/features/playground/hooks/usePlayground";
import { useLessonProgress } from "@/features/playground/hooks/useLessonProgress";
import type { PlaygroundCategory } from "@/types";

/**
 * Lessons of the category the user is currently in, listed under its menu entry.
 * Rendered only for the active category, so the menu stays short and we don't
 * fetch lessons for categories nobody is looking at.
 */
export function SidebarLessons({ category, basePath }: {
  category: PlaygroundCategory;
  basePath: string;
}) {
  const [params]  = useSearchParams();
  const user      = useAuthStore((s) => s.user);
  const isTeacher = user?.role === ROLES.TEACHER || user?.role === ROLES.SUPER_ADMIN;

  const { data: lessons = [], isLoading } = useLessons(category, isTeacher);
  const progress = useLessonProgress(category);

  const activeLessonId = params.get("lesson");
  // Before a lesson is picked the page opens the first one, so highlight it too.
  const highlightedId  = activeLessonId ?? lessons[0]?.id ?? null;

  if (isLoading || lessons.length === 0) return null;

  return (
    <div className="animate-slide-down">
      {lessons.map((lesson, i) => {
        // Categories whose lessons fall into families show a heading before
        // the first lesson of each one (e.g. "Agile & Iterative").
        const groupHeading = lesson.groupName && lesson.groupName !== lessons[i - 1]?.groupName
          ? lesson.groupName
          : null;
        const isActive = lesson.id === highlightedId;
        const complete = progress.isComplete(lesson.id);
        return (
          <div key={lesson.id}>
            {groupHeading && (
              <p className="pl-[4.5rem] pr-3 pt-2 pb-1 text-[9.5px] font-bold uppercase tracking-widest text-slate-400">
                {groupHeading}
              </p>
            )}
          <NavLink
            to={`${basePath}?lesson=${lesson.id}&step=Concept`}
            title={lesson.title}
            className={cn(
              "flex items-center gap-2 pl-[4.5rem] pr-3 py-[6px] text-[12px]",
              "border-l-[3px] transition-colors duration-150",
              isActive
                ? "border-l-primary-900 dark:border-l-primary-400 bg-primary-900/10 dark:bg-primary-300/15 text-primary-900 font-semibold"
                : "border-l-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800",
            )}
          >
            <span className={cn(
              "flex-none w-4 h-4 rounded-full grid place-items-center text-[9px] font-bold",
              complete ? "bg-success text-white"
                : isActive ? "bg-primary-900 theme-fixed text-white"
                : "bg-slate-200 text-slate-500",
            )}>
              {complete ? <CheckIcon className="w-2.5 h-2.5" strokeWidth={3} /> : i + 1}
            </span>
            <span className="truncate">{lesson.title}</span>
            {isTeacher && !lesson.isPublished && (
              <span className="ml-auto text-[9px] font-bold uppercase text-amber-500">draft</span>
            )}
          </NavLink>
          </div>
        );
      })}
    </div>
  );
}
