import { prisma } from "@/lib/prisma";
import { cached, CACHE_KEYS, CACHE_TTL_SECONDS } from "@/lib/cache";

const MONTHS_BACK = 6;

export function monthLabel(date: Date) {
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

/** Exported so partner-facing analytics (services/partner/analytics.service.ts)
 * bucket into the same month boundaries as the admin dashboard, instead of
 * a second, potentially-drifting reimplementation. */
export function lastNMonths(n: number) {
  const months: { key: string; label: string; start: Date; end: Date }[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    months.push({ key: `${start.getFullYear()}-${start.getMonth()}`, label: monthLabel(start), start, end });
  }
  return months;
}

export async function getRevenueByMonth() {
  return cached(CACHE_KEYS.adminRevenueByMonth, CACHE_TTL_SECONDS.long, getRevenueByMonthUncached);
}

async function getRevenueByMonthUncached() {
  try {
    const months = lastNMonths(MONTHS_BACK);
    // Defensive bound even though this is date-scoped — MySQL date-trunc
    // needs raw SQL for a true groupBy-by-month, so this buckets in JS
    // instead (see docs/Operations.md, Section 10's audit); take caps
    // worst-case memory rather than trusting the date filter alone.
    const payments = await prisma.payment.findMany({
      where: { status: "SUCCESS", paidAt: { gte: months[0].start } },
      select: { amount: true, paidAt: true },
      take: 50000,
    });

    return months.map(({ label, start, end }) => ({
      month: label,
      revenue: payments
        .filter((p) => p.paidAt && p.paidAt >= start && p.paidAt < end)
        .reduce((sum, p) => sum + p.amount.toNumber(), 0),
    }));
  } catch {
    return [];
  }
}

export async function getBookingsByMonth() {
  return cached(CACHE_KEYS.adminBookingsByMonth, CACHE_TTL_SECONDS.long, getBookingsByMonthUncached);
}

async function getBookingsByMonthUncached() {
  try {
    const months = lastNMonths(MONTHS_BACK);
    const bookings = await prisma.booking.findMany({
      where: { createdAt: { gte: months[0].start } },
      select: { createdAt: true },
      take: 50000,
    });

    return months.map(({ label, start, end }) => ({
      month: label,
      bookings: bookings.filter((b) => b.createdAt >= start && b.createdAt < end).length,
    }));
  } catch {
    return [];
  }
}

export async function getCustomerGrowthByMonth() {
  return cached(CACHE_KEYS.adminCustomerGrowthByMonth, CACHE_TTL_SECONDS.long, getCustomerGrowthByMonthUncached);
}

async function getCustomerGrowthByMonthUncached() {
  try {
    const months = lastNMonths(MONTHS_BACK);
    const users = await prisma.user.findMany({
      where: { createdAt: { gte: months[0].start } },
      select: { createdAt: true },
      take: 50000,
    });

    return months.map(({ label, start, end }) => ({
      month: label,
      newCustomers: users.filter((u) => u.createdAt >= start && u.createdAt < end).length,
    }));
  } catch {
    return [];
  }
}

export async function getPopularDestinations(take = 6) {
  try {
    const rows = await prisma.booking.groupBy({
      by: ["propertyId"],
      _count: { _all: true },
      orderBy: { _count: { propertyId: "desc" } },
      take: 50,
    });

    const properties = await prisma.property.findMany({
      where: { id: { in: rows.map((r) => r.propertyId) } },
      select: { id: true, city: { select: { name: true } } },
    });
    const cityByProperty = new Map(properties.map((p) => [p.id, p.city.name]));

    const byCity = new Map<string, number>();
    for (const row of rows) {
      const city = cityByProperty.get(row.propertyId);
      if (!city) continue;
      byCity.set(city, (byCity.get(city) ?? 0) + row._count._all);
    }

    return Array.from(byCity.entries())
      .map(([city, bookings]) => ({ city, bookings }))
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, take);
  } catch {
    return [];
  }
}

export async function getMostBookedProperties(take = 6) {
  try {
    const rows = await prisma.booking.groupBy({
      by: ["propertyId"],
      _count: { _all: true },
      orderBy: { _count: { propertyId: "desc" } },
      take,
    });

    const properties = await prisma.property.findMany({
      where: { id: { in: rows.map((r) => r.propertyId) } },
      select: { id: true, name: true },
    });
    const nameByProperty = new Map(properties.map((p) => [p.id, p.name]));

    return rows
      .map((row) => ({
        property: nameByProperty.get(row.propertyId) ?? "Unknown",
        bookings: row._count._all,
      }))
      .filter((r) => r.property !== "Unknown");
  } catch {
    return [];
  }
}

/**
 * Gross revenue per host (what guests actually paid — sum of successful
 * Payment rows on their properties), not a net-of-commission payout.
 * PlatformSettings.commissionRate exists in the schema but nothing in the
 * app reads it yet — payouts are a distinct, not-yet-built feature, so
 * this deliberately stays gross rather than fabricating a net figure from
 * a rate nothing else honors.
 */
export async function getTopHostsByRevenue(take = 6) {
  return cached(`${CACHE_KEYS.adminTopHostsByRevenue}:${take}`, CACHE_TTL_SECONDS.long, () =>
    getTopHostsByRevenueUncached(take),
  );
}

async function getTopHostsByRevenueUncached(take: number) {
  try {
    // Trailing 12 months, not all-time — Payment has no direct ownerId
    // field (it's Payment -> Booking -> Property -> ownerId), so this
    // can't be a single groupBy the way getGuestAnalyticsSummary's
    // top-spenders query is; bounding by date is what keeps this from
    // loading an ever-growing full table into memory as Payment rows
    // accumulate (see Section 10's audit in docs/Operations.md). A
    // trailing-year window is also arguably the more useful "top hosts"
    // metric anyway, not just a performance compromise.
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const payments = await prisma.payment.findMany({
      where: { status: "SUCCESS", createdAt: { gte: twelveMonthsAgo } },
      select: { amount: true, booking: { select: { property: { select: { ownerId: true } } } } },
    });

    const byOwner = new Map<string, number>();
    for (const payment of payments) {
      const ownerId = payment.booking.property.ownerId;
      byOwner.set(ownerId, (byOwner.get(ownerId) ?? 0) + payment.amount.toNumber());
    }

    const topOwnerIds = Array.from(byOwner.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, take)
      .map(([ownerId]) => ownerId);

    const owners = await prisma.user.findMany({
      where: { id: { in: topOwnerIds } },
      select: { id: true, firstName: true, lastName: true },
    });
    const nameByOwner = new Map(owners.map((o) => [o.id, `${o.firstName} ${o.lastName}`]));

    return topOwnerIds.map((ownerId) => ({
      host: nameByOwner.get(ownerId) ?? "Unknown",
      revenue: byOwner.get(ownerId) ?? 0,
    }));
  } catch {
    return [];
  }
}
