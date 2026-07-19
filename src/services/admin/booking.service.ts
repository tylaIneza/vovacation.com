import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function getAdminBookings(filters?: { status?: string; search?: string }) {
  try {
    const where: Prisma.BookingWhereInput = {};
    if (filters?.status) where.status = filters.status as Prisma.EnumBookingStatusFilter["equals"];
    if (filters?.search) {
      where.OR = [
        { bookingNumber: { contains: filters.search } },
        { user: { email: { contains: filters.search } } },
        { property: { name: { contains: filters.search } } },
      ];
    }

    return await prisma.booking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        property: { select: { name: true, slug: true } },
        room: { select: { name: true } },
        payment: true,
      },
    });
  } catch {
    return [];
  }
}

export type AdminBooking = Awaited<ReturnType<typeof getAdminBookings>>[number];
