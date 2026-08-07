"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reviewSchema, editReviewSchema, type ReviewInput, type EditReviewInput } from "@/features/review/schemas";
import { captureEvent } from "@/lib/analytics/posthog-server";

export async function createReview(input: ReviewInput) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const booking = await prisma.booking.findUnique({ where: { id: parsed.data.bookingId } });
  if (!booking || booking.userId !== session.user.id || booking.status !== "COMPLETED") {
    return { success: false as const, error: "This booking isn't eligible for a review" };
  }

  await prisma.review.create({
    data: {
      userId: session.user.id,
      propertyId: booking.propertyId,
      bookingId: booking.id,
      rating: parsed.data.rating,
      cleanliness: parsed.data.cleanliness,
      comfort: parsed.data.comfort,
      location: parsed.data.location,
      facilities: parsed.data.facilities,
      staff: parsed.data.staff,
      title: parsed.data.title,
      comment: parsed.data.comment,
      status: "PENDING",
    },
  });

  revalidatePath("/dashboard/reviews");
  captureEvent(session.user.id, "review_submitted", { propertyId: booking.propertyId, rating: parsed.data.rating });
  return { success: true as const };
}

export async function updateReview(input: EditReviewInput) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const parsed = editReviewSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const review = await prisma.review.findUnique({
    where: { id: parsed.data.reviewId },
    include: { property: { select: { slug: true } } },
  });
  if (!review || review.userId !== session.user.id) {
    return { success: false as const, error: "Review not found" };
  }

  await prisma.review.update({
    where: { id: review.id },
    data: {
      rating: parsed.data.rating,
      cleanliness: parsed.data.cleanliness,
      comfort: parsed.data.comfort,
      location: parsed.data.location,
      facilities: parsed.data.facilities,
      staff: parsed.data.staff,
      title: parsed.data.title,
      comment: parsed.data.comment,
      status: "PENDING", // re-moderate after edits
    },
  });

  revalidatePath("/dashboard/reviews");
  // Was possibly APPROVED and visible on the hotel page before this edit
  // reset it to PENDING — reflect its disappearance immediately rather
  // than waiting out the page's ISR window.
  revalidatePath(`/hotel/${review.property.slug}`);
  return { success: true as const };
}

export async function deleteReview(reviewId: string) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    include: { property: { select: { slug: true } } },
  });
  if (!review || review.userId !== session.user.id) {
    return { success: false as const, error: "Review not found" };
  }

  await prisma.review.delete({ where: { id: reviewId } });
  revalidatePath("/dashboard/reviews");
  revalidatePath(`/hotel/${review.property.slug}`);
  return { success: true as const };
}
