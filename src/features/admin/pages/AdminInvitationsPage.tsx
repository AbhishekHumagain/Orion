import { useMemo, useState } from "react";
import {
  ArrowPathIcon,
  EnvelopeIcon,
  MagnifyingGlassIcon,
  NoSymbolIcon,
  UserPlusIcon,
} from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { InviteTeacherModal } from "../components/InviteTeacherModal";
import { CreateTeacherModal } from "../components/CreateTeacherModal";
import {
  useInvitations,
  useResendInvitation,
  useRevokeInvitation,
} from "../hooks/useInvitations";
import type { TeacherInvitation, TeacherInvitationStatus } from "@/types";
import { LoadError } from "@/components/shared/LoadError";

const statusOptions = [
  { value: "",         label: "All statuses" },
  { value: "Pending",  label: "Pending" },
  { value: "Accepted", label: "Accepted" },
  { value: "Revoked",  label: "Revoked" },
];

function recipient(i: TeacherInvitation): string {
  const name = `${i.firstName ?? ""} ${i.lastName ?? ""}`.trim();
  return name || i.email;
}

function when(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      year: "numeric", month: "short", day: "numeric",
    });
  } catch {
    return "—";
  }
}

/**
 * The status shown to admins folds expiry into the stored status.
 * Expiry is derived from a timestamp rather than stored, so a lapsed invitation is
 * still "Pending" in the database — surfacing that verbatim would be misleading.
 */
function statusBadge(i: TeacherInvitation) {
  if (i.status === "Accepted") return <Badge variant="success" size="sm" dot>Accepted</Badge>;
  if (i.status === "Revoked")  return <Badge variant="default" size="sm" dot>Revoked</Badge>;
  if (i.isExpired)             return <Badge variant="warning" size="sm" dot>Expired</Badge>;
  return <Badge variant="primary" size="sm" dot>Pending</Badge>;
}

export function AdminInvitationsPage() {
  const [status, setStatus]   = useState<"" | TeacherInvitationStatus>("");
  const [search, setSearch]   = useState("");
  const [inviting, setInviting] = useState(false);
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<TeacherInvitation | null>(null);

  const { data, isLoading, isError } = useInvitations(status ? { status } : undefined);
  const resend = useResendInvitation();
  const revoke = useRevokeInvitation();

  const invitations = data?.data ?? [];

  // Filtered on the client so typing doesn't issue a request per keystroke; the
  // server-side `search` parameter is there for when this list outgrows one page.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invitations;
    return invitations.filter((i) =>
      [i.email, i.firstName, i.lastName, i.note]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q)),
    );
  }, [invitations, search]);

  const confirmRevoke = () => {
    if (!revoking) return;
    revoke.mutate(revoking.id, { onSuccess: () => setRevoking(null) });
  };

  return (
    <div className="space-y-6">
      {isError && <LoadError what="the invitations" />}

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="heading-2">Teacher Invitations</h1>
          <p className="body-sm text-slate-500 mt-1">
            Teachers cannot sign themselves up — invite them here, or create the account
            directly.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            leftIcon={<UserPlusIcon className="w-4 h-4" />}
            onClick={() => setCreating(true)}
          >
            Create directly
          </Button>
          <Button
            leftIcon={<EnvelopeIcon className="w-4 h-4" />}
            onClick={() => setInviting(true)}
          >
            Invite teacher
          </Button>
        </div>
      </div>

      {/* ── Filters ──────────────────────────────────────────────────────── */}
      <div className="flex items-end gap-3 flex-wrap">
        <div className="w-full sm:w-72">
          <Input
            placeholder="Search by name, email or note…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAddon={<MagnifyingGlassIcon className="w-4 h-4" />}
          />
        </div>
        <div className="w-full sm:w-48">
          <Select
            options={statusOptions}
            value={status}
            onChange={(e) => setStatus(e.target.value as "" | TeacherInvitationStatus)}
          />
        </div>
      </div>

      {/* ── Table ────────────────────────────────────────────────────────── */}
      <Card variant="bordered" padding="none">
        <Table
          loading={isLoading}
          emptyState={
            !isLoading && filtered.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <EnvelopeIcon className="w-9 h-9 text-slate-300 mb-3" />
                <p className="text-sm text-slate-500">
                  {search || status
                    ? "No invitations match these filters."
                    : "No invitations yet. Invite a teacher to get started."}
                </p>
              </div>
            ) : null
          }
        >
          {filtered.length > 0 && (
            <>
              <Table.Head>
                <Table.Row>
                  <Table.Th>Recipient</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Invited</Table.Th>
                  <Table.Th>Expires</Table.Th>
                  <Table.Th>Sent</Table.Th>
                  <Table.Th className="text-right">Actions</Table.Th>
                </Table.Row>
              </Table.Head>
              <Table.Body>
                {filtered.map((i) => {
                  // Only a pending invitation can be acted on; accepted and revoked are final.
                  const actionable = i.status === "Pending";
                  const busy = resend.isPending && resend.variables === i.id;

                  return (
                    <Table.Row key={i.id}>
                      <Table.Td>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">{recipient(i)}</p>
                          <p className="text-xs text-slate-400 truncate">{i.email}</p>
                        </div>
                      </Table.Td>
                      <Table.Td>{statusBadge(i)}</Table.Td>
                      <Table.Td className="text-slate-500">{when(i.creationTime)}</Table.Td>
                      <Table.Td className="text-slate-500">{when(i.expiresAt)}</Table.Td>
                      <Table.Td className="text-slate-500">
                        {i.sendCount === 0 ? "Not sent" : `${i.sendCount}×`}
                      </Table.Td>
                      <Table.Td className="text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={!actionable || busy}
                          loading={busy}
                          title={
                            actionable
                              ? "Send again with a new link — the current link stops working"
                              : `Cannot resend a ${i.status.toLowerCase()} invitation`
                          }
                          onClick={() => resend.mutate(i.id)}
                          leftIcon={<ArrowPathIcon className="w-4 h-4" />}
                        >
                          Resend
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          disabled={!actionable}
                          title={
                            actionable
                              ? "Revoke so the link stops working"
                              : `Cannot revoke a ${i.status.toLowerCase()} invitation`
                          }
                          onClick={() => setRevoking(i)}
                          leftIcon={<NoSymbolIcon className="w-4 h-4" />}
                        >
                          Revoke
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

      <InviteTeacherModal open={inviting} onClose={() => setInviting(false)} />
      <CreateTeacherModal open={creating} onClose={() => setCreating(false)} />

      <ConfirmDialog
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        onConfirm={confirmRevoke}
        title="Revoke this invitation?"
        message={
          revoking
            ? `${revoking.email} will no longer be able to use their link. You can invite them again afterwards.`
            : ""
        }
        confirmLabel="Revoke"
        loading={revoke.isPending}
      />
    </div>
  );
}
