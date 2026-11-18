import { useEffect, useId, useMemo, useRef, useState, type ElementType, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRightIcon,
  BookOpenIcon,
  DocumentTextIcon,
  MagnifyingGlassIcon,
  PresentationChartBarIcon,
  RectangleStackIcon,
  Squares2X2Icon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/constants";
import { Badge } from "@/components/ui/Badge";
import { MIN_SEARCH_LENGTH, useGlobalSearch, type SearchItem } from "../hooks/useGlobalSearch";

const ICONS: Record<SearchItem["kind"], ElementType> = {
  Page:        Squares2X2Icon,
  Lesson:      BookOpenIcon,
  SrsDocument: DocumentTextIcon,
  UmlDiagram:  PresentationChartBarIcon,
  WbsDocument: RectangleStackIcon,
  User:        UserIcon,
};

const IS_MAC = typeof navigator !== "undefined" && /mac/i.test(navigator.platform);

/** The title with the part that matched the term set in bold. */
function Highlighted({ text, term }: { text: string; term: string }) {
  const at = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-semibold text-primary-900">{text.slice(at, at + term.length)}</mark>
      {text.slice(at + term.length)}
    </>
  );
}

/**
 * Global search — the box in the header. Results appear as you type, grouped by
 * what they are; arrow keys move, Enter opens, Escape closes. Ctrl/⌘ K focuses
 * it from anywhere.
 */
export function GlobalSearch() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const listId    = useId();
  const rootRef   = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);

  const [term, setTerm]         = useState("");
  const [open, setOpen]         = useState(false);
  const [position, setPosition] = useState(0);

  const { items, active, isSearching, isError } = useGlobalSearch(term);
  const trimmed = term.trim();

  // The last row is always "see everything in the library", so Enter has
  // somewhere to go even when nothing matched.
  const libraryPath = `${ROUTES.CONTENT}?q=${encodeURIComponent(trimmed)}`;
  const rowCount    = items.length + 1;
  const showPanel   = open && trimmed.length > 0;

  // Rows grouped for display, each remembering its index in `items`.
  const groups = useMemo(() => {
    const out: { name: string; rows: { item: SearchItem; index: number }[] }[] = [];
    items.forEach((item, index) => {
      const last = out[out.length - 1];
      if (last?.name === item.group) last.rows.push({ item, index });
      else out.push({ name: item.group, rows: [{ item, index }] });
    });
    return out;
  }, [items]);

  // New results: start from the top again.
  useEffect(() => { setPosition(0); }, [trimmed, items.length]);

  // Ctrl/⌘ K from anywhere.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Click outside closes the panel.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Arriving somewhere new ends the search.
  useEffect(() => {
    setOpen(false);
    setTerm("");
  }, [location.pathname, location.search]);

  // Keep the highlighted row in view when moving by keyboard.
  useEffect(() => {
    if (!showPanel) return;
    document.getElementById(`${listId}-${position}`)?.scrollIntoView({ block: "nearest" });
  }, [position, showPanel, listId]);

  const go = (to: string) => {
    setOpen(false);
    setTerm("");
    inputRef.current?.blur();
    navigate(to);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      // First Escape closes the results; a second one clears the box.
      if (showPanel) setOpen(false); else setTerm("");
      return;
    }
    if (!trimmed) return;

    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setPosition((p) => (p + (e.key === "ArrowDown" ? 1 : rowCount - 1)) % rowCount);
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(position < items.length ? items[position].to : libraryPath);
    }
  };

  return (
    <div ref={rootRef} className="relative flex-1 max-w-md mx-auto">
      <div role="search" className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Search lessons, documents and pages"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showPanel ? `${listId}-${position}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={term}
          onChange={(e) => { setTerm(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search lessons, documents and pages…"
          className={cn(
            "w-full h-9 pl-9 pr-14 rounded-lg border border-surface-border bg-surface-subtle",
            "text-sm text-slate-700 placeholder:text-slate-400",
            "focus:outline-none focus:ring-2 focus:ring-primary-700/30 focus:border-primary-700",
            "transition-colors duration-150",
          )}
        />
        {!term && (
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded border border-surface-border bg-white text-[10px] font-medium text-slate-400 pointer-events-none">
            {IS_MAC ? "⌘K" : "Ctrl K"}
          </kbd>
        )}
      </div>

      {showPanel && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl border border-surface-border bg-white shadow-card-md overflow-hidden">
          <ul id={listId} role="listbox" aria-label="Search results" className="max-h-[min(28rem,70vh)] overflow-y-auto py-1.5">
            {!active && (
              <li role="presentation" className="px-4 py-3 text-sm text-slate-500">
                Type at least {MIN_SEARCH_LENGTH} characters to search.
              </li>
            )}

            {groups.map((group) => (
              <li key={group.name} role="presentation">
                <p className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {group.name}
                </p>
                <ul role="group" aria-label={group.name}>
                  {group.rows.map(({ item, index }) => {
                    const Icon = ICONS[item.kind];
                    const isActive = index === position;
                    return (
                      <li
                        key={item.key}
                        id={`${listId}-${index}`}
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setPosition(index)}
                        // mousedown, not click: the input must not lose focus first.
                        onMouseDown={(e) => { e.preventDefault(); go(item.to); }}
                        className={cn(
                          "flex items-center gap-3 px-4 py-2 cursor-pointer",
                          isActive ? "bg-primary-900/10 dark:bg-primary-300/15" : "bg-white",
                        )}
                      >
                        <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center flex-none">
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm text-slate-800 truncate">
                            <Highlighted text={item.title} term={trimmed} />
                          </span>
                          {item.detail && (
                            <span className="block text-xs text-slate-500 truncate">{item.detail}</span>
                          )}
                        </span>
                        {item.isDraft && <Badge variant="warning" size="sm">Draft</Badge>}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}

            {active && isError && (
              <li role="presentation" className="px-4 py-2 text-sm text-error">
                Lessons and documents could not be searched just now.
              </li>
            )}
            {active && !isError && isSearching && (
              <li role="presentation" className="px-4 py-2 text-sm text-slate-400">Searching…</li>
            )}
            {active && !isError && !isSearching && items.length === 0 && (
              <li role="presentation" className="px-4 py-3 text-sm text-slate-500">
                Nothing found for “{trimmed}”.
              </li>
            )}

            {active && (
              <li
                id={`${listId}-${items.length}`}
                role="option"
                aria-selected={position === items.length}
                onMouseEnter={() => setPosition(items.length)}
                onMouseDown={(e) => { e.preventDefault(); go(libraryPath); }}
                className={cn(
                  "flex items-center gap-2 mx-1.5 mt-1.5 px-2.5 py-2 rounded-lg border-t border-surface-border cursor-pointer text-sm text-primary-800",
                  position === items.length ? "bg-primary-900/10 dark:bg-primary-300/15" : "bg-white",
                )}
              >
                <ArrowRightIcon className="w-4 h-4 flex-none" />
                <span className="truncate">Search the Content Library for “{trimmed}”</span>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
