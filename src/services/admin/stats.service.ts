import { prisma } from "@/lib/prisma";
import { format } from "date-fns";

export async function getAdminOverviewStats() {
  try {
    const [
      totalUsers,
      totalCustomers,
      totalHotelOwners,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      totalProperties,
      approvedProperties,
      pendingProperties,
      totalReviews,
      pendingReviews,
      grossBookingValue,
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.user.count({ where: { deletedAt: null, role: "CUSTOMER" } }),
      prisma.user.count({ where: { deletedAt: null, role: "HOTEL_OWNER" } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: "PENDING" } }),
      prisma.booking.count({ where: { status: "CONFIRMED" } }),
      prisma.booking.count({ where: { status: "CANCELLED" } }),
      prisma.property.count({ where: { deletedAt: null } }),
      prisma.property.count({ where: { status: "APPROVED", deletedAt: null } }),
      // SUBMITTED is the current partner-submission flow; PENDING is the
      // legacy pre-onboarding value — both mean "awaiting admin review".
      prisma.property.count({ where: { status: { in: ["SUBMITTED", "PENDING"] }, deletedAt: null } }),
      prisma.review.count(),
      prisma.review.count({ where: { status: "PENDING" } }),
      prisma.booking.aggregate({
        where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      totalUsers,
      totalCustomers,
      totalHotelOwners,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      totalProperties,
      approvedProperties,
      pendingProperties,
      totalReviews,
      pendingReviews,
      // Sum of confirmed/completed booking totals — real, derived directly
      // from existing data. Commission/partner-payout figures are NOT shown
      // here since no Commission/Payout model exists yet (see plan notes) —
      // fabricating them would violate "no fake statistics."
      grossBookingValue: grossBookingValue._sum.totalAmount?.toNumber() ?? 0,
    };
  } catch {
    return {
      totalUsers: 0,
      totalCustomers: 0,
      totalHotelOwners: 0,
      totalBookings: 0,
      pendingBookings: 0,
      confirmedBookings: 0,
      cancelledBookings: 0,
      totalProperties: 0,
      approvedProperties: 0,
      pendingProperties: 0,
      totalReviews: 0,
      pendingReviews: 0,
      grossBookingValue: 0,
    };
  }
}

export async function getRecentBookings(take = 8) {
  try {
    return await prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      take,
      include: {
        user: { select: { firstName: true, lastName: true } },
        property: { select: { name: true } },
      },
    });
  } catch {
    return [];
  }
}

export async function getRecentUsers(take = 8) {
  try {
    return await prisma.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, firstName: true, lastName: true, email: true, role: true, createdAt: true },
    });
  } catch {
    return [];
  }
}

/** Cheap counts for sidebar badges — kept separate from getAdminOverviewStats so every page nav doesn't pay for the full stats query. */
export async function getAdminNavCounts() {
  try {
    const [pendingProperties, pendingReviews, pendingBookings] = await Promise.all([
      prisma.property.count({ where: { status: { in: ["SUBMITTED", "PENDING"] }, deletedAt: null } }),
      prisma.review.count({ where: { status: "PENDING" } }),
      prisma.booking.count({ where: { status: "PENDING" } }),
    ]);
    return { pendingProperties, pendingReviews, pendingBookings };
  } catch {
    return { pendingProperties: 0, pendingReviews: 0, pendingBookings: 0 };
  }
}

/** Daily booking counts for the overview trend chart — bucketed in JS since MySQL date-truncation needs raw SQL. */
export async function getBookingsTrend(days = 14) {
  try {
    const start = new Date();
    start.setDate(start.getDate() - (days - 1));
    start.setHours(0, 0, 0, 0);

    // Bounded even though this is already date-scoped (default 14-day
    // window) — a defensive cap consistent with Section 10's audit in
    // docs/Operations.md, cheap insurance against this ever being called
    // with a much larger `days` value.
    const bookings = await prisma.booking.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true },
      take: 10000,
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
