import { prisma } from "@/lib/prisma";

export interface PropertyRatingSummary {
  average: number;
  count: number;
}

export async function getPropertyRatings(
  propertyIds: string[],
): Promise<Map<string, PropertyRatingSummary>> {
  if (propertyIds.length === 0) return new Map();

  const rows = await prisma.review.groupBy({
    by: ["propertyId"],
    where: { propertyId: { in: propertyIds }, status: "APPROVED" },
    _avg: { rating: true },
    _count: { _all: true },
  });

  return new Map(
    rows.map((row) => [
      row.propertyId,
      { average: row._avg.rating ?? 0, count: row._count._all },
    ]),
  );
}

export async function getPropertyReviewDetail(propertyId: string, take = 10) {
  const [aggregate, reviews] = await Promise.all([
    prisma.review.aggregate({
      where: { propertyId, status: "APPROVED" },
      _avg: {
        rating: true,
        cleanliness: true,
        comfort: true,
        location: true,
        facilities: true,
        staff: true,
      },
      _count: { _all: true },
    }),
    prisma.review.findMany({
      where: { propertyId, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take,
      include: { user: { select: { firstName: true, lastName: true, avatar: true } } },
    }),
  ]);

  return {
    average: aggregate._avg.rating ?? 0,
    count: aggregate._count._all,
    breakdown: {
      cleanliness: aggregate._avg.cleanliness,
      comfort: aggregate._avg.comfort,
      location: aggregate._avg.location,
      facilities: aggregate._avg.facilities,
      staff: aggregate._avg.staff,
    },
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      createdAt: r.createdAt,
      reviewerName: `${r.user.firstName} ${r.user.lastName.charAt(0)}.`,
      reviewerAvatar: r.user.avatar,
    })),
  };
}

export type PropertyReviewDetail = Awaited<ReturnType<typeof getPropertyReviewDetail>>;

export async function getUserReviews(userId: string) {
  try {
    return await prisma.review.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { property: { select: { name: true, slug: true } } },
    });
  } catch {
    return [];
  }
}

export type UserReview = Awaited<ReturnType<typeof getUserReviews>>[number];

/**
 * Past, non-cancelled bookings the user hasn't reviewed yet. There's no
 * background job (yet) that flips CONFIRMED -> COMPLETED after checkout, so
 * eligibility is date-driven rather than status-driven.
 */
export async function getReviewableBookings(userId: string) {
  try {
    return await prisma.booking.findMany({
      where: {
        userId,
        status: { in: ["CONFIRMED", "COMPLETED"] },
        checkOutDate: { lt: new Date() },
        review: null,
      },
      orderBy: { checkOutDate: "desc" },
      include: { property: { select: { name: true, slug: true } } },
    });
  } catch {
    return [];
  }
}
