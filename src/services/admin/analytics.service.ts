import { prisma } from "@/lib/prisma";

const MONTHS_BACK = 6;

function monthLabel(date: Date) {
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

function lastNMonths(n: number) {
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
  try {
    const months = lastNMonths(MONTHS_BACK);
    const payments = await prisma.payment.findMany({
      where: { status: "SUCCESS", paidAt: { gte: months[0].start } },
      select: { amount: true, paidAt: true },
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
  try {
    const months = lastNMonths(MONTHS_BACK);
    const bookings = await prisma.booking.findMany({
      where: { createdAt: { gte: months[0].start } },
      select: { createdAt: true },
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
  try {
    const months = lastNMonths(MONTHS_BACK);
    const users = await prisma.user.findMany({
      where: { createdAt: { gte: months[0].start } },
      select: { createdAt: true },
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
