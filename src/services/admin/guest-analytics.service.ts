import { prisma } from "@/lib/prisma";
import { cached, CACHE_KEYS, CACHE_TTL_SECONDS } from "@/lib/cache";

/**
 * "Guest" here means anyone who has made at least one stay booking —
 * partners/admins can technically hold a Booking row too (nothing stops
 * it), but in practice this is the traveler-facing side of the platform,
 * mirroring how host analytics (getTopHostsByRevenue) is scoped to
 * property owners.
 */
export async function getGuestAnalyticsSummary(topTake = 6) {
  return cached(`${CACHE_KEYS.adminGuestAnalytics}:${topTake}`, CACHE_TTL_SECONDS.long, () =>
    getGuestAnalyticsSummaryUncached(topTake),
  );
}

async function getGuestAnalyticsSummaryUncached(topTake: number) {
  try {
    const bookingCounts = await prisma.booking.groupBy({
      by: ["userId"],
      where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
      _count: { _all: true },
    });

    const totalGuests = bookingCounts.length;
    const repeatGuests = bookingCounts.filter((row) => row._count._all >= 2).length;
    const repeatGuestRate = totalGuests > 0 ? Math.round((repeatGuests / totalGuests) * 1000) / 10 : 0;

    // groupBy + orderBy on the aggregate does the sum-and-rank in SQL —
    // this used to load every successful Payment row ever into memory just
    // to reduce it to `topTake` numbers in JS, an unbounded-growth query
    // against a table that only ever grows (see Section 10's audit in
    // docs/Operations.md).
    const topSpenders = await prisma.payment.groupBy({
      by: ["userId"],
      where: { status: "SUCCESS" },
      _sum: { amount: true },
      orderBy: { _sum: { amount: "desc" } },
      take: topTake,
    });

    const topUsers = await prisma.user.findMany({
      where: { id: { in: topSpenders.map((row) => row.userId) } },
      select: { id: true, firstName: true, lastName: true },
    });
    const nameByUser = new Map(topUsers.map((u) => [u.id, `${u.firstName} ${u.lastName}`]));

    const topGuestsBySpend = topSpenders.map((row) => ({
      guest: nameByUser.get(row.userId) ?? "Unknown",
      spend: row._sum.amount?.toNumber() ?? 0,
    }));

    return { totalGuests, repeatGuests, repeatGuestRate, topGuestsBySpend };
  } catch {
    return { totalGuests: 0, repeatGuests: 0, repeatGuestRate: 0, topGuestsBySpend: [] };
  }
}
