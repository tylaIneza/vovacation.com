"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Bell, BellDot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markNotificationRead, markAllNotificationsRead } from "@/actions/notification.actions";
import { cn } from "@/lib/utils";
import type { UserNotification } from "@/services/notification.service";

export function NotificationList({ notifications }: { notifications: UserNotification[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const hasUnread = notifications.some((n) => !n.read);

  function handleMarkRead(id: string) {
    startTransition(async () => {
      await markNotificationRead(id);
      router.refresh();
    });
  }

  function handleMarkAllRead() {
    startTransition(async () => {
      await markAllNotificationsRead();
      router.refresh();
    });
  }

  if (notifications.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
        You&apos;re all caught up — no notifications yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {hasUnread ? (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" disabled={isPending} onClick={handleMarkAllRead}>
            Mark all as read
          </Button>
        </div>
      ) : null}

      {notifications.map((notification) => (
        <button
          key={notification.id}
          type="button"
          onClick={() => !notification.read && handleMarkRead(notification.id)}
          className={cn(
            "flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors",
            notification.read ? "border-border" : "border-primary-200 bg-primary-50/50",
          )}
        >
          {notification.read ? (
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <BellDot className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          )}
          <div>
            <p className="text-sm font-medium">{notification.title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{notification.message}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatDistanceToNow(notification.createdAt, { addSuffix: true })}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}
