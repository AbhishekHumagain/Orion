import { Fragment } from "react";
import { Menu, Transition } from "@headlessui/react";
import { useNavigate } from "react-router-dom";
import {
  BellIcon,
  AcademicCapIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  ShieldExclamationIcon,
  SparklesIcon,
  UserPlusIcon,
  EyeSlashIcon,
} from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";
import {
  useMarkAllNotificationsSeen,
  useMarkNotificationSeen,
  useNotifications,
} from "../hooks/useNotifications";
import type { AppNotification } from "@/types";

/** Icon per notification type; anything unrecognised falls back to the bell. */
function iconFor(type: string) {
  switch (type) {
    case "LessonPublished":    return SparklesIcon;
    case "DocumentPublished":  return DocumentTextIcon;
    case "LessonCompleted":    return CheckCircleIcon;
    case "QuizPassed":         return AcademicCapIcon;
    case "InvitationAccepted": return UserPlusIcon;
    case "PasswordChanged":    return ShieldExclamationIcon;
    case "ContentModerated":   return EyeSlashIcon;
    default:                   return BellIcon;
  }
}

/** Compact relative time — exact timestamps are noise in a notification list. */
function ago(iso: string): string {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60)     return "just now";
  if (seconds < 3600)   return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604_800) return `${Math.floor(seconds / 86_400)}d ago`;
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

/**
 * Bell with unread badge and a dropdown of recent notifications.
 *
 * Live updates come from the SignalR stream mounted in the app shell; this component
 * only reads the cache those updates patch, so it needs no connection of its own.
 */
export function NotificationBell() {
  const navigate = useNavigate();
  const { data, isLoading } = useNotifications();
  const markSeen    = useMarkNotificationSeen();
  const markAllSeen = useMarkAllNotificationsSeen();

  const notifications = data?.data ?? [];
  const unread = data?.unreadCount ?? 0;

  const open = (notification: AppNotification) => {
    if (!notification.isSeen) markSeen.mutate(notification.id);
    if (notification.link) navigate(notification.link);
  };

  return (
    <Menu as="div" className="relative">
      <Menu.Button
        className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
      >
        <BellIcon className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-semibold ring-2 ring-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Menu.Button>

      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <Menu.Items className="absolute right-0 mt-2 w-80 sm:w-96 origin-top-right rounded-xl bg-white shadow-lg ring-1 ring-black/5 focus:outline-none z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <p className="font-semibold text-slate-800 text-sm">Notifications</p>
            {unread > 0 && (
              <button
                onClick={() => markAllSeen.mutate()}
                disabled={markAllSeen.isPending}
                className="text-xs text-indigo-600 hover:underline disabled:opacity-50"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading && (
              <p className="px-4 py-8 text-center text-sm text-slate-400">Loading…</p>
            )}

            {!isLoading && notifications.length === 0 && (
              <div className="px-4 py-10 text-center">
                <BellIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">Nothing yet.</p>
                <p className="text-xs text-slate-400 mt-1">
                  You'll hear about new lessons and your progress here.
                </p>
              </div>
            )}

            {notifications.map((notification) => {
              const Icon = iconFor(notification.type);
              return (
                <Menu.Item key={notification.id}>
                  {({ active }) => (
                    <button
                      onClick={() => open(notification)}
                      className={cn(
                        "w-full text-left flex gap-3 px-4 py-3 border-b border-slate-50 last:border-0",
                        active && "bg-slate-50",
                        !notification.isSeen && "bg-indigo-50/40",
                      )}
                    >
                      <Icon
                        className={cn(
                          "w-5 h-5 shrink-0 mt-0.5",
                          notification.type === "PasswordChanged"
                            ? "text-amber-500"
                            : "text-indigo-500",
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-800">
                          {notification.title}
                        </span>
                        {notification.message && (
                          <span className="block text-xs text-slate-500 mt-0.5">
                            {notification.message}
                          </span>
                        )}
                        <span className="block text-[11px] text-slate-400 mt-1">
                          {ago(notification.createdAt)}
                        </span>
                      </span>
                      {!notification.isSeen && (
                        <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0 mt-2" />
                      )}
                    </button>
                  )}
                </Menu.Item>
              );
            })}
          </div>
        </Menu.Items>
      </Transition>
    </Menu>
  );
}
