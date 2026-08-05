import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserNotifications } from "@/services/notification.service";
import { NotificationList } from "@/components/dashboard/notification-list";

export const metadata: Metadata = { title: "Notifications", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/notifications");

  const notifications = await getUserNotifications(session.user.id);

  return <NotificationList notifications={notifications} />;
}
