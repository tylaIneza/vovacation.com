import { prisma } from "@/lib/prisma";

export async function getPendingReviews() {
  try {
    return await prisma.review.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        property: { select: { name: true, slug: true } },
      },
    });
  } catch {
    return [];
  }
}

export type PendingReview = Awaited<ReturnType<typeof getPendingReviews>>[number];
