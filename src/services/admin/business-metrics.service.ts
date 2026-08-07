import { prisma } from "@/lib/prisma";
import { cached, CACHE_KEYS, CACHE_TTL_SECONDS } from "@/lib/cache";

/**
 * The metrics genuinely missing from what already existed elsewhere in
 * admin (revenue/booking trends, top destinations/hotels/experiences,
 * returning-customer rate — see /admin/analytics and getGuestAnalyticsSummary)
 * before this section. Windowed to a trailing period (default 30 days)
 * except CLV, which is inherently a lifetime metric by definition.
 */
export async function getBusinessMetricsSummary(days = 30) {
  return cached(`${CACHE_KEYS.adminBusinessMetrics}:${days}`, CACHE_TTL_SECONDS.long, () =>
    getBusinessMetricsSummaryUncached(days),
  );
}

async function getBusinessMetricsSummaryUncached(days: number) {
  try {
    const since = new Date(Date.now() - days * 86_400_000);
    const now = new Date();

    const [revenueAgg, bookingsByStatus, refundAgg] = await Promise.all([
      prisma.payment.aggregate({ where: { status: "SUCCESS", createdAt: { gte: since } }, _sum: { amount: true } }),
      prisma.booking.groupBy({ by: ["status"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
      prisma.refund.aggregate({ where: { status: "PROCESSED", createdAt: { gte: since } }, _sum: { amount: true } }),
    ]);

    const totalRevenue = revenueAgg._sum.amount?.toNumber() ?? 0;
    const totalBookings = bookingsByStatus.reduce((sum, row) => sum + row._count._all, 0);
    const cancelledBookings = bookingsByStatus.find((row) => row.status === "CANCELLED")?._count._all ?? 0;
    const confirmedOrCompleted = bookingsByStatus
      .filter((row) => row.status === "CONFIRMED" || row.status === "COMPLETED")
      .reduce((sum, row) => sum + row._count._all, 0);
    const totalRefunded = refundAgg._sum.amount?.toNumber() ?? 0;

    const averageBookingValue = totalBookings > 0 ? Math.round((totalRevenue / totalBookings) * 100) / 100 : 0;
    const cancellationRate = totalBookings > 0 ? Math.round((cancelledBookings / totalBookings) * 1000) / 10 : 0;
    const refundRate = totalRevenue > 0 ? Math.round((totalRefunded / totalRevenue) * 1000) / 10 : 0;
    // The closest thing to a "conversion rate" computable from persisted
    // data — search events are log-only, not a DB table (see Section 13 /
    // docs/Operations.md), so a true search->booking conversion rate isn't
    // queryable here. This measures checkout follow-through instead: of
    // bookings actually created, how many became a real confirmed stay
    // rather than being abandoned/cancelled before payment completed. Real
    // top-of-funnel conversion (visit -> search -> booking) is what
    // PostHog's own funnel tooling (Section 14) is for.
    const checkoutCompletionRate = totalBookings > 0 ? Math.round((confirmedOrCompleted / totalBookings) * 1000) / 10 : 0;

    // Occupancy: booked room-nights (CONFIRMED/COMPLETED bookings,
    // clipped to the window) over available room-nights (total room
    // quantity x days in the window). Doesn't account for
    // RoomAvailability's per-date isBlocked flags — a deliberate
    // simplification (a small, defensible approximation) rather than a
    // second, heavier query walking every date in the window.
    const [totalRoomUnits, overlappingBookings] = await Promise.all([
      prisma.room.aggregate({
        where: { status: "AVAILABLE", deletedAt: null, property: { status: "APPROVED", deletedAt: null } },
        _sum: { quantity: true },
      }),
      prisma.booking.findMany({
        where: {
          status: { in: ["CONFIRMED", "COMPLETED"] },
          checkInDate: { lt: now },
          checkOutDate: { gt: since },
        },
        select: { checkInDate: true, checkOutDate: true },
        take: 20000,
      }),
    ]);

    const roomUnits = totalRoomUnits._sum.quantity ?? 0;
    const availableRoomNights = roomUnits * days;
    const bookedRoomNights = overlappingBookings.reduce((sum, booking) => {
      const clippedStart = booking.checkInDate > since ? booking.checkInDate : since;
      const clippedEnd = booking.checkOutDate < now ? booking.checkOutDate : now;
      const nights = Math.max(0, Math.round((clippedEnd.getTime() - clippedStart.getTime()) / 86_400_000));
      return sum + nights;
    }, 0);
    const occupancyRate = availableRoomNights > 0 ? Math.min(100, Math.round((bookedRoomNights / availableRoomNights) * 1000) / 10) : 0;

    // CLV: lifetime, not windowed — average total spend per unique paying
    // customer across all time, the simplest honest average-CLV figure
    // computable without a cohort/retention model.
    const [lifetimeRevenueAgg, payerRows] = await Promise.all([
      prisma.payment.aggregate({ where: { status: "SUCCESS" }, _sum: { amount: true } }),
      prisma.payment.groupBy({ by: ["userId"], where: { status: "SUCCESS" } }),
    ]);
    const lifetimeRevenue = lifetimeRevenueAgg._sum.amount?.toNumber() ?? 0;
    const payingCustomers = payerRows.length;
    const averageCustomerLifetimeValue = payingCustomers > 0 ? Math.round((lifetimeRevenue / payingCustomers) * 100) / 100 : 0;

    return {
      windowDays: days,
      totalRevenue,
      totalBookings,
      averageBookingValue,
      cancellationRate,
      refundRate,
      checkoutCompletionRate,
      occupancyRate,
      averageCustomerLifetimeValue,
      payingCustomers,
    };
  } catch {
    return {
      windowDays: days,
      totalRevenue: 0,
      totalBookings: 0,
      averageBookingValue: 0,
      cancellationRate: 0,
      refundRate: 0,
      checkoutCompletionRate: 0,
      occupancyRate: 0,
      averageCustomerLifetimeValue: 0,
      payingCustomers: 0,
    };
  }
}

export type BusinessMetricsSummary = Awaited<ReturnType<typeof getBusinessMetricsSummary>>;
