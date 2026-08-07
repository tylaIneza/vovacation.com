import { prisma } from "@/lib/prisma";
import { format } from "date-fns";
import { computePartnerBadges } from "@/lib/badges";

export async function getMyProperties(ownerId: string) {
  return prisma.property.findMany({
    where: { ownerId, deletedAt: null },
    include: { images: { where: { isCover: true }, take: 1 }, country: true, city: true, _count: { select: { rooms: true, bookings: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getMyPropertyById(propertyId: string, ownerId: string) {
  return prisma.property.findFirst({
    where: { id: propertyId, ownerId, deletedAt: null },
    include: {
      images: { orderBy: { order: "asc" } },
      amenities: { include: { amenity: true } },
      rooms: {
        where: { deletedAt: null },
        include: {
          images: { orderBy: { order: "asc" } },
          availability: { orderBy: { date: "asc" } },
          // Actual occupied date ranges, straight from Booking — the same
          // source of truth assertRoomAvailableTx uses to prevent double
          // booking (RoomAvailability.bookedUnits is never incremented
          // anywhere, so it can't be trusted for this).
          bookings: {
            where: { status: { in: ["CONFIRMED", "PENDING"] }, checkOutDate: { gte: new Date() } },
            select: { checkInDate: true, checkOutDate: true },
          },
        },
      },
      country: true,
      city: true,
    },
  });
}

export async function getMyPropertyStats(ownerId: string) {
  const [properties, bookings, recentBookings] = await Promise.all([
    prisma.property.groupBy({
      by: ["status"],
      where: { ownerId, deletedAt: null },
      _count: true,
    }),
    prisma.booking.count({ where: { property: { ownerId } } }),
    prisma.booking.findMany({
      where: { property: { ownerId } },
      include: { property: { select: { name: true } }, user: { select: { firstName: true, lastName: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const statusCounts = Object.fromEntries(properties.map((p) => [p.status, p._count]));

  return {
    totalProperties: properties.reduce((sum, p) => sum + p._count, 0),
    liveProperties: statusCounts.APPROVED ?? 0,
    draftProperties: statusCounts.DRAFT ?? 0,
    submittedProperties: (statusCounts.SUBMITTED ?? 0) + (statusCounts.PENDING ?? 0),
    changesRequestedProperties: statusCounts.CHANGES_REQUESTED ?? 0,
    totalBookings: bookings,
    recentBookings,
  };
}

/**
 * Cross-property stats behind a host's computed badges (see
 * src/lib/badges.ts) — average rating and completed/cancelled booking
 * counts across every property this owner has, not per-property, since
 * that's what "Superhost"-style trust signals are meant to represent.
 * Used both on the partner dashboard (their own badges) and on a public
 * property page's "Hosted by" block (badges shown to guests).
 */
export async function getOwnerBadgeStats(ownerId: string) {
  const [owner, ratingAggregate, completedBookingsCount, cancelledBookingsCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: ownerId }, select: { verificationStatus: true } }),
    prisma.review.aggregate({
      where: { property: { ownerId }, status: "APPROVED" },
      _avg: { rating: true },
    }),
    prisma.booking.count({ where: { property: { ownerId }, status: "COMPLETED" } }),
    prisma.booking.count({ where: { property: { ownerId }, status: "CANCELLED" } }),
  ]);

  return computePartnerBadges({
    verificationStatus: owner?.verificationStatus ?? null,
    averageRating: ratingAggregate._avg.rating,
    completedBookingsCount,
    cancelledBookingsCount,
  });
}

/** Cheap counts for the sidebar "My Properties" badge — things the owner needs to act on, not just review status. */
export async function getMyNavCounts(ownerId: string) {
  try {
    const needsAttention = await prisma.property.count({
      where: { ownerId, deletedAt: null, status: { in: ["CHANGES_REQUESTED", "REJECTED"] } },
    });
    return { needsAttention };
  } catch {
    return { needsAttention: 0 };
  }
}

/** Properties the owner should look at — awaiting review, or blocked on their own changes. */
export async function getPropertiesNeedingAttention(ownerId: string) {
  try {
    return await prisma.property.findMany({
      where: { ownerId, deletedAt: null, status: { in: ["SUBMITTED", "PENDING", "CHANGES_REQUESTED", "REJECTED"] } },
      select: { id: true, name: true, status: true, rejectionReason: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 5,
    });
  } catch {
    return [];
  }
}

/** Daily booking counts for the overview trend chart, scoped to this owner's properties. */
export async function getMyBookingsTrend(ownerId: string, days = 14) {
  try {
    const start = new Date();
    start.setDate(start.getDate() - (days - 1));
    start.setHours(0, 0, 0, 0);

    const bookings = await prisma.booking.findMany({
      where: { property: { ownerId }, createdAt: { gte: start } },
      select: { createdAt: true },
    });

    const buckets = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      buckets.set(d.toISOString().slice(0, 10), 0);
    }
    for (const booking of bookings) {
      const key = booking.createdAt.toISOString().slice(0, 10);
      if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }

    return Array.from(buckets.entries()).map(([date, count]) => ({
      day: format(new Date(date), "MMM d"),
      bookings: count,
    }));
  } catch {
    return [];
  }
}
