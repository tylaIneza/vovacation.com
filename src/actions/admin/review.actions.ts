"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";

export async function approveReview(reviewId: string) {
  const session = await requirePermission("MANAGE_REVIEWS");
  const review = await prisma.review.update({
    where: { id: reviewId },
    data: { status: "APPROVED" },
    include: { property: { select: { slug: true } } },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "APPROVE_REVIEW",
    entityType: "Review",
    entityId: reviewId,
  });

  revalidatePath("/admin/reviews");
  // The hotel page's review list/average rating is baked into its ISR'd
  // HTML (revalidate: 300) — this makes a newly-approved review show up
  // immediately instead of waiting out the window.
  revalidatePath(`/hotel/${review.property.slug}`);
  return { success: true as const };
}

export async function rejectReview(reviewId: string) {
  const session = await requirePermission("MANAGE_REVIEWS");
  const review = await prisma.review.delete({
    where: { id: reviewId },
    include: { property: { select: { slug: true } } },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "REJECT_REVIEW",
    entityType: "Review",
    entityId: reviewId,
  });

  revalidatePath("/admin/reviews");
  revalidatePath(`/hotel/${review.property.slug}`);
  return { success: true as const };
}
