"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";

export async function approveReview(reviewId: string) {
  const session = await requirePermission("MANAGE_REVIEWS");
  await prisma.review.update({ where: { id: reviewId }, data: { approved: true } });

  await recordAuditLog({
    actorId: session.user.id,
    action: "APPROVE_REVIEW",
    entityType: "Review",
    entityId: reviewId,
  });

  revalidatePath("/admin/reviews");
  return { success: true as const };
}

export async function rejectReview(reviewId: string) {
  const session = await requirePermission("MANAGE_REVIEWS");
  await prisma.review.delete({ where: { id: reviewId } });

  await recordAuditLog({
    actorId: session.user.id,
    action: "REJECT_REVIEW",
    entityType: "Review",
    entityId: reviewId,
  });

  revalidatePath("/admin/reviews");
  return { success: true as const };
}
