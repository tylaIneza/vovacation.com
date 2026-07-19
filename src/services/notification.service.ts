import { prisma } from "@/lib/prisma";

export async function getUserNotifications(userId: string) {
  try {
    return await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  } catch {
    return [];
  }
}

export type UserNotification = Awaited<ReturnType<typeof getUserNotifications>>[number];

export async function getUnreadNotificationCount(userId: string) {
  try {
    return await prisma.notification.count({ where: { userId, read: false } });
  } catch {
    return 0;
  }
}
