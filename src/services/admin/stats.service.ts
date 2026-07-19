import { prisma } from "@/lib/prisma";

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
      prisma.property.count({ where: { status: "PENDING", deletedAt: null } }),
      prisma.review.count(),
      prisma.review.count({ where: { approved: false } }),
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
