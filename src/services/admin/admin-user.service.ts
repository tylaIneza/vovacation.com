import { prisma } from "@/lib/prisma";

export async function getAdminAccounts() {
  try {
    return await prisma.user.findMany({
      where: { role: { in: ["SUPER_ADMIN", "ADMIN"] } },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      include: {
        permissions: { select: { permission: true } },
        _count: { select: { adminLogs: true } },
      },
    });
  } catch {
    return [];
  }
}

export type AdminAccount = Awaited<ReturnType<typeof getAdminAccounts>>[number];
