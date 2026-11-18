import { useEffect, useState } from "react";
import {
  ArrowUpOnSquareIcon,
  EyeIcon,
  EyeSlashIcon,
  MagnifyingGlassIcon,
  RectangleStackIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useModerateContent,
  useModerationContent,
  type ModerationAction,
} from "../hooks/useModeration";
import { FEATURES, FEATURE_ORDER, authorLabel, moderationDate, publishBlocked } from "../moderation";
import { ModerationActionModal } from "../components/ModerationActionModal";
import { ModerationPreviewModal } from "../components/ModerationPreviewModal";
import type { ModeratedContent, ModerationFeature, ModerationListParams } from "@/types";
import { LoadError } from "@/components/shared/LoadError";

const PAGE_SIZE = 15;

type StatusFilter = "" | "published" | "unpublished";
type AuthorFilter = "" | NonNullable<ModerationListParams["authorRole"]>;

const STATUS_OPTIONS = [
  { value: "",            label: "Any status" },
  { value: "published",   label: "Published" },
  { value: "unpublished", label: "Unpublished" },
];

const AUTHOR_OPTIONS = [
  { value: "",           label: "Any author" },
  { value: "Student",    label: "Students" },
  { value: "Teacher",    label: "Teachers" },
  { value: "SuperAdmin", label: "Administrators" },
];

export function AdminContentPage() {
  const [feature, setFeature] = useState<ModerationFeature | null>(null);
  const [search,  setSearch]  = useState("");
  const [status,  setStatus]  = useState<StatusFilter>("");
  const [author,  setAuthor]  = useState<AuthorFilter>("");
  const [page,    setPage]    = useState(1);

  const [preview, setPreview] = useState<ModeratedContent | null>(null);
  const [target,  setTarget]  = useState<{ item: ModeratedContent; action: ModerationAction } | null>(null);

  const term = useDebounce(search.trim(), 300);

  // Any change of filter starts again from the first page.
  useEffect(() => { setPage(1); }, [feature, term, status, author]);

  const { data, isLoading, isFetching, isError } = useModerationContent({
    feature:     feature ?? undefined,
    search:      term || undefined,
    isPublished: status === "" ? undefined : status === "published",
    authorRole:  author || undefined,
    page,
    size: PAGE_SIZE,
  });
  const moderate = useModerateContent();

  const items      = data?.items ?? [];
  const total      = data?.total ?? 0;
  const counts     = data?.counts;
  const allCount   = counts ? FEATURE_ORDER.reduce((sum, f) => sum + (counts[f] ?? 0), 0) : undefined;
  const pageCount  = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const firstShown = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastShown  = Math.min(page * PAGE_SIZE, total);
  const isFiltered = !!term || status !== "" || author !== "" || feature !== null;

  // Deleting the last row of the last page would otherwise leave an empty page behind.
  useEffect(() => {
    if (data && page > 1 && data.items.length === 0) setPage((p) => Math.max(1, p - 1));
  }, [data, page]);

  const confirm = (reason: string) => {
    if (!target) return;
    moderate.mutate(
      { item: target.item, action: target.action, reason: reason || undefined },
      { onSuccess: () => setTarget(null) },
    );
  };

  const tabs: { key: ModerationFeature | null; label: string; count?: number }[] = [
    { key: null, label: "All content", count: allCount },
    ...FEATURE_ORDER.map((f) => ({ key: f, label: FEATURES[f].label, count: counts?.[f] })),
  ];

  return (
    <div className="space-y-6">
      {isError && <LoadError what="the content list" />}

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div>
        <h1 className="heading-2">Content Moderation</h1>
        <p className="body-sm text-slate-500 mt-1">
          Review what teachers and students have created. Unpublish or delete anything that should not be there, and publish it again once it is fixed.
        </p>
      </div>

      {/* ── Feature tabs ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Content type">
        {tabs.map((tab) => {
          const active = tab.key === feature;
          return (
            <button
              key={tab.key ?? "all"}
              role="tab"
              aria-selected={active}
              onClick={() => setFeature(tab.key)}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors",
                active
                  ? "bg-primary-600 theme-fixed border-primary-600 text-white"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50",
              )}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className={cn(
                  "text-xs rounded-md px-1.5 py-0.5",
                  active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500",
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Filters ──────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-72">
          <Input
            placeholder="Search by title…"
            aria-label="Search by title"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAddon={<MagnifyingGlassIcon className="w-4 h-4" />}
          />
        </div>
        <div className="w-40">
          <Select
            aria-label="Status"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
          />
        </div>
        <div className="w-44">
          <Select
            aria-label="Author"
            options={AUTHOR_OPTIONS}
            value={author}
            onChange={(e) => setAuthor(e.target.value as AuthorFilter)}
          />
        </div>
      </div>

      {/* ── Table ────────────────────────────────────────────────────────── */}
      <Card variant="bordered" padding="none">
        <Table
          loading={isLoading}
          className={cn(isFetching && !isLoading && "opacity-60 transition-opacity")}
          emptyState={
            !isLoading && items.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <RectangleStackIcon className="w-9 h-9 text-slate-300 mb-3" />
                <p className="text-sm text-slate-500">
                  {isFiltered ? "Nothing matches these filters." : "No content has been created yet."}
                </p>
              </div>
            ) : null
          }
        >
          {items.length > 0 && (
            <>
              <Table.Head>
                <Table.Row>
                  <Table.Th>Content</Table.Th>
                  <Table.Th>Author</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Updated</Table.Th>
                  <Table.Th className="text-right">Actions</Table.Th>
                </Table.Row>
              </Table.Head>
              <Table.Body>
                {items.map((item) => {
                  const who = authorLabel(item);
                  return (
                    <Table.Row key={`${item.feature}-${item.id}`}>
                      <Table.Td className="max-w-md">
                        <button
                          onClick={() => setPreview(item)}
                          className="block max-w-full text-left font-medium text-slate-800 hover:text-primary-600 truncate"
                          title="Preview"
                        >
                          {item.title || "Untitled"}
                        </button>
                        <div className="flex items-center gap-2 mt-1 min-w-0">
                          <Badge variant={FEATURES[item.feature].badge} size="sm">{FEATURES[item.feature].noun}</Badge>
                          {item.detail && <span className="text-xs text-slate-400 truncate">{item.detail}</span>}
                        </div>
                      </Table.Td>
                      <Table.Td>
                        <p className="text-slate-700">{who.name}</p>
                        {who.role && <p className="text-xs text-slate-400">{who.role}</p>}
                      </Table.Td>
                      <Table.Td>
                        <Badge variant={item.isPublished ? "success" : "default"} size="sm" dot>
                          {item.isPublished ? "Published" : "Unpublished"}
                        </Badge>
                      </Table.Td>
                      <Table.Td className="text-slate-500 whitespace-nowrap">{moderationDate(item.updatedAt)}</Table.Td>
                      <Table.Td className="text-right whitespace-nowrap">
                        <Button
                          size="sm" variant="ghost" title="Preview" aria-label={`Preview ${item.title}`}
                          onClick={() => setPreview(item)}
                        >
                          <EyeIcon className="w-4 h-4" />
                        </Button>
                        {item.isPublished ? (
                          <Button
                            size="sm" variant="ghost" title="Unpublish" aria-label={`Unpublish ${item.title}`}
                            onClick={() => setTarget({ item, action: "unpublish" })}
                          >
                            <EyeSlashIcon className="w-4 h-4" />
                          </Button>
                        ) : (
                          <Button
                            size="sm" variant="ghost"
                            title={publishBlocked(item) ?? "Publish"}
                            aria-label={`Publish ${item.title}`}
                            disabled={!item.canPublish}
                            className="text-emerald-600 hover:bg-emerald-50"
                            onClick={() => setTarget({ item, action: "publish" })}
                          >
                            <ArrowUpOnSquareIcon className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          size="sm" variant="ghost" title="Delete" aria-label={`Delete ${item.title}`}
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setTarget({ item, action: "delete" })}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </Table.Td>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </>
          )}
        </Table>
      </Card>

      {/* ── Paging ───────────────────────────────────────────────────────── */}
      {total > 0 && (
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <p className="text-sm text-slate-500">
            Showing {firstShown}–{lastShown} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-sm text-slate-500">Page {page} of {pageCount}</span>
            <Button size="sm" variant="outline" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      <ModerationPreviewModal
        item={preview}
        onClose={() => setPreview(null)}
        // One dialog at a time: the confirmation replaces the preview rather than stacking on it.
        onAction={(item, action) => { setPreview(null); setTarget({ item, action }); }}
      />

      <ModerationActionModal
        target={target}
        loading={moderate.isPending}
        onClose={() => setTarget(null)}
        onConfirm={confirm}
      />
    </div>
  );
}
