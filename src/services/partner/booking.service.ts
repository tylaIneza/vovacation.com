import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function getMyBookings(ownerId: string, filters?: { status?: string }) {
  const where: Prisma.BookingWhereInput = { property: { ownerId } };
  if (filters?.status) where.status = filters.status as Prisma.EnumBookingStatusFilter["equals"];

  return prisma.booking.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      property: { select: { name: true, slug: true } },
      room: { select: { name: true } },
      // Only the status, never provider/transactionId — a property owner
      // has no reason to see the payment processor's internal references.
      payment: { select: { status: true } },
    },
  });
}

export type MyBooking = Awaited<ReturnType<typeof getMyBookings>>[number];

/**
 * Scoped by ownerId in the query itself (not just role) — a HOTEL_OWNER
 * must only ever see bookings on their own properties. Returns null for
 * both "doesn't exist" and "not yours", so callers 404 either way instead
 * of leaking which bookings exist for other owners.
 */
export async function getMyBookingById(bookingId: string, ownerId: string) {
  return prisma.booking.findFirst({
    where: { id: bookingId, property: { ownerId } },
    include: {
      user: { select: { firstName: true, lastName: true, email: true, phone: true } },
      property: { select: { id: true, name: true, slug: true, address: true } },
      room: { select: { name: true, maxGuests: true, beds: true, bathroomCount: true } },
      payment: { select: { status: true, amount: true, currency: true, paidAt: true } },
      review: { select: { rating: true, comment: true } },
    },
  });
}

export type MyBookingDetail = NonNullable<Awaited<ReturnType<typeof getMyBookingById>>>;
