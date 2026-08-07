import { prisma } from "@/lib/prisma";
import { lastNMonths } from "@/services/admin/analytics.service";

/**
 * Gross revenue (what guests actually paid — successful Payment rows on
 * this owner's properties), not net of platform commission. See the same
 * caveat on getTopHostsByRevenue in the admin analytics service —
 * PlatformSettings.commissionRate isn't wired into anything yet.
 */
export async function getMyRevenueSummary(ownerId: string) {
  const months = lastNMonths(6);

  const payments = await prisma.payment.findMany({
    where: { status: "SUCCESS", booking: { property: { ownerId } } },
    select: { amount: true, paidAt: true, booking: { select: { propertyId: true, property: { select: { name: true } } } } },
  });

  const totalRevenue = payments.reduce((sum, p) => sum + p.amount.toNumber(), 0);

  const revenueByMonth = months.map(({ label, start, end }) => ({
    month: label,
    revenue: payments
      .filter((p) => p.paidAt && p.paidAt >= start && p.paidAt < end)
      .reduce((sum, p) => sum + p.amount.toNumber(), 0),
  }));

  const byProperty = new Map<string, { name: string; revenue: number }>();
  for (const payment of payments) {
    const key = payment.booking.propertyId;
    const existing = byProperty.get(key);
    const amount = payment.amount.toNumber();
    if (existing) existing.revenue += amount;
    else byProperty.set(key, { name: payment.booking.property.name, revenue: amount });
  }

  const topProperties = Array.from(byProperty.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6)
    .map((p) => ({ property: p.name, revenue: p.revenue }));

  return { totalRevenue, revenueByMonth, topProperties };
}
