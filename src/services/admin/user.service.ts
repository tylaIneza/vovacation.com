import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function getAdminUsers(filters?: { role?: string; search?: string }) {
  try {
    const where: Prisma.UserWhereInput = {};
    if (filters?.role) where.role = filters.role as Prisma.EnumUserRoleFilter["equals"];
    if (filters?.search) {
      where.OR = [
        { email: { contains: filters.search } },
        { firstName: { contains: filters.search } },
        { lastName: { contains: filters.search } },
      ];
    }

    return await prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        avatar: true,
        createdAt: true,
        deletedAt: true,
        _count: { select: { bookings: true, propertiesOwned: true } },
      },
    });
  } catch {
    return [];
  }
}

export type AdminUser = Awaited<ReturnType<typeof getAdminUsers>>[number];
