import { prisma } from "@/lib/prisma";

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
        include: { images: { orderBy: { order: "asc" } }, availability: { orderBy: { date: "asc" } } },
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
