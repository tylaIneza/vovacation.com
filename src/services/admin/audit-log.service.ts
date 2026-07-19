import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

const PAGE_SIZE = 30;

export async function getAuditLogs(filters?: { actorId?: string; action?: string; page?: number }) {
  try {
    const where: Prisma.AdminLogWhereInput = {};
    if (filters?.actorId) where.adminId = filters.actorId;
    if (filters?.action) where.action = { contains: filters.action };

    const page = filters?.page ?? 1;

    const [logs, total] = await Promise.all([
      prisma.adminLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: PAGE_SIZE,
        skip: (page - 1) * PAGE_SIZE,
        include: { admin: { select: { firstName: true, lastName: true, email: true } } },
      }),
      prisma.adminLog.count({ where }),
    ]);

    return { logs, total, page, pageSize: PAGE_SIZE };
  } catch {
    return { logs: [], total: 0, page: 1, pageSize: PAGE_SIZE };
  }
}

export type AuditLogEntry = Awaited<ReturnType<typeof getAuditLogs>>["logs"][number];
