import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MagnifyingGlassIcon, TrashIcon, UsersIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Avatar } from "@/components/ui/Avatar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useAuthStore } from "@/store";
import { useBoUsers, useDeleteUser } from "../hooks/useAdmin";
import type { KeycloakUser } from "@/types";
import { LoadError } from "@/components/shared/LoadError";

function fullName(u: KeycloakUser): string {
  const n = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim();
  return n || u.username;
}

function joined(ts?: number): string {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return "—";
  }
}

export function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const { data, isLoading, isError } = useBoUsers();
  const deleteUser = useDeleteUser();

  // A user picked in global search arrives as ?q=<name>.
  const [params] = useSearchParams();
  const [search, setSearch] = useState(() => params.get("q") ?? "");
  useEffect(() => { setSearch(params.get("q") ?? ""); }, [params]);
  const [target, setTarget] = useState<KeycloakUser | null>(null);

  const users = data?.data ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.username, u.email, u.firstName, u.lastName, fullName(u)]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q))
    );
  }, [users, search]);

  const confirmDelete = () => {
    if (!target) return;
    deleteUser.mutate(target.id, { onSuccess: () => setTarget(null) });
  };

  return (
    <div className="space-y-6">
      {isError && <LoadError what="the user list" />}

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="heading-2">User Management</h1>
          <p className="body-sm text-slate-500 mt-1">
            {isLoading ? "Loading users…" : `${data?.total ?? users.length} user${users.length === 1 ? "" : "s"} in the realm`}
          </p>
        </div>
        <div className="w-full sm:w-72">
          <Input
            placeholder="Search by name, username or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAddon={<MagnifyingGlassIcon className="w-4 h-4" />}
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
                <UsersIcon className="w-9 h-9 text-slate-300 mb-3" />
                <p className="text-sm text-slate-500">
                  {search ? "No users match your search." : "No users found."}
                </p>
              </div>
            ) : null
          }
        >
          {filtered.length > 0 && (
            <>
              <Table.Head>
                <Table.Row>
                  <Table.Th>User</Table.Th>
                  <Table.Th>Email</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Joined</Table.Th>
                  <Table.Th className="text-right">Actions</Table.Th>
                </Table.Row>
              </Table.Head>
              <Table.Body>
                {filtered.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <Table.Row key={u.id}>
                      <Table.Td>
                        <div className="flex items-center gap-3">
                          <Avatar name={fullName(u)} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-800 truncate">{fullName(u)}</p>
                            <p className="text-xs text-slate-400 truncate">@{u.username}</p>
                          </div>
                        </div>
                      </Table.Td>
                      <Table.Td className="text-slate-600">{u.email ?? "—"}</Table.Td>
                      <Table.Td>
                        <Badge variant={u.enabled ? "success" : "default"} size="sm" dot>
                          {u.enabled ? "Active" : "Disabled"}
                        </Badge>
                      </Table.Td>
                      <Table.Td className="text-slate-500">{joined(u.createdTimestamp)}</Table.Td>
                      <Table.Td className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          disabled={isSelf}
                          title={isSelf ? "You cannot delete your own account" : "Delete user"}
                          onClick={() => setTarget(u)}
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

      {/* ── Delete confirmation ──────────────────────────────────────────── */}
      <ConfirmDialog
        open={target !== null}
        onClose={() => setTarget(null)}
        onConfirm={confirmDelete}
        loading={deleteUser.isPending}
        title="Delete user"
        message={
          target
            ? `Permanently delete ${fullName(target)} (@${target.username})? This removes the account from Keycloak and cannot be undone.`
            : ""
        }
        confirmLabel="Delete user"
      />
    </div>
  );
}
