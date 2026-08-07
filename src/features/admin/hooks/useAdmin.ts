import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { adminApi, boUsersApi } from "@/api";
import { QK } from "@/lib/constants";

// ─── Dashboard ────────────────────────────────────────────────────────────────

/** Aggregate platform stats (users / content / logins). */
export function useDashboardStats() {
  return useQuery({
    queryKey: QK.admin.stats,
    queryFn:  () => adminApi.getStats(),
  });
}

/** Paginated cross-feature activity feed. */
export function useActivities(page = 1, size = 20) {
  return useQuery({
    queryKey: QK.admin.activities(page, size),
    queryFn:  () => adminApi.getActivities(page, size),
  });
}

// ─── User management ──────────────────────────────────────────────────────────

/** All Keycloak realm users. */
export function useBoUsers() {
  return useQuery({
    queryKey: QK.admin.users,
    queryFn:  () => boUsersApi.getAll(),
  });
}

/** Permanently delete a user from Keycloak. */
export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => boUsersApi.delete(userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.admin.users });
      qc.invalidateQueries({ queryKey: QK.admin.stats });
      toast.success("User deleted.");
    },
    onError: () => toast.error("Could not delete user. Please try again."),
  });
}
