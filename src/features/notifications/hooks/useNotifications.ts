import { useEffect, useRef } from "react";
import { HubConnectionBuilder, HubConnectionState, LogLevel, type HubConnection } from "@microsoft/signalr";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/api";
import { API_ORIGIN } from "@/api/client";
import { getFreshAccessToken } from "@/api/session";
import { QK } from "@/lib/constants";
import { useAuthStore } from "@/store";
import type { NotificationPage, RealtimeNotification } from "@/types";

const PAGE_SIZE = 20;

/** The signed-in user's notifications, newest first. */
export function useNotifications() {
  return useQuery({
    queryKey: QK.notifications.all({ take: PAGE_SIZE }),
    queryFn:  () => notificationsApi.getMine({ take: PAGE_SIZE }),
  });
}

export function useMarkNotificationSeen() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => notificationsApi.markSeen(id),

    // Patched locally rather than refetched: the badge should drop the instant the user
    // clicks, and a round trip for one boolean is wasted.
    onSuccess: (_data, id) => {
      queryClient.setQueryData<NotificationPage>(
        QK.notifications.all({ take: PAGE_SIZE }),
        (page) =>
          page && {
            ...page,
            data: page.data.map((n) => (n.id === id ? { ...n, isSeen: true } : n)),
            unreadCount: Math.max(0, page.unreadCount - (page.data.find((n) => n.id === id)?.isSeen ? 0 : 1)),
          },
      );
    },
  });
}

export function useMarkAllNotificationsSeen() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationsApi.markAllSeen(),
    onSuccess: () => {
      queryClient.setQueryData<NotificationPage>(
        QK.notifications.all({ take: PAGE_SIZE }),
        (page) =>
          page && {
            ...page,
            data: page.data.map((n) => ({ ...n, isSeen: true })),
            unreadCount: 0,
          },
      );
    },
  });
}

/**
 * Keeps a SignalR connection open and folds pushed notifications into the cache.
 *
 * Mounted once, from the app shell. The hub is authenticated, and a browser cannot set
 * an Authorization header on a WebSocket handshake, so the token goes through
 * accessTokenFactory — SignalR puts it in the query string, which the API accepts for
 * hub paths only.
 */
export function useNotificationStream() {
  const queryClient    = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const connectionRef   = useRef<HubConnection | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;

    const connection = new HubConnectionBuilder()
      .withUrl(`${API_ORIGIN}/hubs/notifications`, {
        // Asked for on every connection attempt, and renewed first if it is about to
        // expire — a reconnect hours into a session must not present a stale token.
        accessTokenFactory: () => getFreshAccessToken().then((token) => token ?? "", () => ""),
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on("notification", (incoming: RealtimeNotification) => {
      queryClient.setQueryData<NotificationPage>(
        QK.notifications.all({ take: PAGE_SIZE }),
        (page) => {
          const notification = { ...incoming, isSeen: false };

          // No cached page yet: let the next read fetch it rather than inventing one.
          if (!page) return page;

          // The server may redeliver a message; keying on id keeps the list unique.
          if (page.data.some((n) => n.id === notification.id)) return page;

          return {
            ...page,
            data:        [notification, ...page.data].slice(0, PAGE_SIZE),
            total:       page.total + 1,
            // Taken from the server, not incremented locally, so the badge cannot drift
            // if a push is missed while offline.
            unreadCount: incoming.unreadCount,
          };
        },
      );

      // A newly published document belongs in the reader's document lists straight
      // away — otherwise an editor that is already open would not show it until reload.
      if (incoming.type === "DocumentPublished") {
        for (const tool of ["uml", "srs", "wbs"]) {
          void queryClient.invalidateQueries({ queryKey: [tool, "documents"] });
          void queryClient.invalidateQueries({ queryKey: [tool, "diagrams"] });
        }
      }
    });

    connection.start().catch(() => {
      // A failed connection is not worth interrupting the user for: notifications still
      // arrive on the next page load, which is what the stored rows are for.
    });

    connectionRef.current = connection;

    return () => {
      connectionRef.current = null;
      if (connection.state !== HubConnectionState.Disconnected) {
        void connection.stop();
      }
    };
  }, [isAuthenticated, queryClient]);
}
