// ─── Notifications ────────────────────────────────────────────────────────────
// Rows arrive from GET /api/notifications; live ones over the SignalR hub at
// /hubs/notifications. Both carry the same shape so the UI treats them alike.

export type NotificationType =
  | "LessonPublished"
  | "DocumentPublished"
  | "LessonCompleted"
  | "QuizPassed"
  | "InvitationAccepted"
  | "PasswordChanged"
  | "ProfileUpdated"
  | "ContentModerated";

export interface AppNotification {
  id:        string;
  /** Server-side enum name. Unknown values are rendered with a neutral icon. */
  type:      NotificationType | string;
  title:     string;
  message:   string | null;
  /** App-relative path to open, or null. */
  link:      string | null;
  isSeen:    boolean;
  createdAt: string;
}

/** GET /api/notifications */
export interface NotificationPage {
  data:        AppNotification[];
  total:       number;
  /** Every unread notification, not just this page — it drives the badge. */
  unreadCount: number;
}

/** Pushed over the hub. Carries the recipient's unread count so the badge stays exact. */
export interface RealtimeNotification {
  id:          string;
  type:        NotificationType | string;
  title:       string;
  message:     string | null;
  link:        string | null;
  createdAt:   string;
  unreadCount: number;
}
