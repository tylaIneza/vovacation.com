import { prisma } from "@/lib/prisma";
import { computeGuestBadges } from "@/lib/badges";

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
      include: { user: { select: { firstName: true, lastName: true, avatar: true, emailVerified: true } } },
    }),
  ]);

  // Batched (2 queries total, not 2 per reviewer) badge inputs for whichever
  // guests appear on this page of reviews — see computeGuestBadges.
  const reviewerIds = [...new Set(reviews.map((r) => r.userId))];
  const [completedStays, approvedReviews] = reviewerIds.length
    ? await Promise.all([
        prisma.booking.groupBy({
          by: ["userId"],
          where: { userId: { in: reviewerIds }, status: "COMPLETED" },
          _count: { _all: true },
        }),
        prisma.review.groupBy({
          by: ["userId"],
          where: { userId: { in: reviewerIds }, status: "APPROVED" },
          _count: { _all: true },
        }),
      ])
    : [[], []];
  const completedStaysByUser = new Map(completedStays.map((row) => [row.userId, row._count._all]));
  const approvedReviewsByUser = new Map(approvedReviews.map((row) => [row.userId, row._count._all]));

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
      reviewerBadges: computeGuestBadges({
        emailVerified: Boolean(r.user.emailVerified),
        completedBookingsCount: completedStaysByUser.get(r.userId) ?? 0,
        approvedReviewsCount: approvedReviewsByUser.get(r.userId) ?? 0,
      }),
    })),
  };
}

export type PropertyReviewDetail = Awaited<ReturnType<typeof getPropertyReviewDetail>>;

/** A single guest's own badges, for their own profile/dashboard (not the batched, review-page version above). */
export async function getGuestBadges(userId: string) {
  const [user, completedBookingsCount, approvedReviewsCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { emailVerified: true } }),
    prisma.booking.count({ where: { userId, status: "COMPLETED" } }),
    prisma.review.count({ where: { userId, status: "APPROVED" } }),
  ]);

  return computeGuestBadges({
    emailVerified: Boolean(user?.emailVerified),
    completedBookingsCount,
    approvedReviewsCount,
  });
}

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
