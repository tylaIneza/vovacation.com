"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";
import { couponSchema, type CouponInput } from "@/features/admin/schemas-content";

function firstError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? fallback;
  }
  return fallback;
}

export async function createCoupon(input: CouponInput) {
  const session = await requirePermission("MANAGE_PROMOTIONS");
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.coupon.findUnique({ where: { code: parsed.data.code } });
  if (existing) return { success: false as const, error: "That code already exists" };

  const coupon = await prisma.coupon.create({
    data: {
      code: parsed.data.code,
      discountType: parsed.data.discountType,
      value: parsed.data.value,
      minSpend: parsed.data.minSpend ?? null,
      maxDiscount: parsed.data.maxDiscount ?? null,
      expiryDate: parsed.data.expiryDate ? new Date(parsed.data.expiryDate) : null,
      active: parsed.data.active,
    },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "COUPON_CREATED",
    entityType: "Coupon",
    entityId: coupon.id,
    newValue: { code: coupon.code, discountType: coupon.discountType, value: coupon.value.toString(), active: coupon.active },
  });

  revalidatePath("/admin/coupons");
  return { success: true as const };
}

export async function updateCoupon(id: string, input: CouponInput) {
  const session = await requirePermission("MANAGE_PROMOTIONS");
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.coupon.findFirst({ where: { code: parsed.data.code, NOT: { id } } });
  if (existing) return { success: false as const, error: "That code already exists" };

  const before = await prisma.coupon.findUnique({ where: { id } });

  const coupon = await prisma.coupon.update({
    where: { id },
    data: {
      code: parsed.data.code,
      discountType: parsed.data.discountType,
      value: parsed.data.value,
      minSpend: parsed.data.minSpend ?? null,
      maxDiscount: parsed.data.maxDiscount ?? null,
      expiryDate: parsed.data.expiryDate ? new Date(parsed.data.expiryDate) : null,
      active: parsed.data.active,
    },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "COUPON_UPDATED",
    entityType: "Coupon",
    entityId: id,
    previousValue: before
      ? { code: before.code, discountType: before.discountType, value: before.value.toString(), active: before.active }
      : undefined,
    newValue: { code: coupon.code, discountType: coupon.discountType, value: coupon.value.toString(), active: coupon.active },
  });

  revalidatePath("/admin/coupons");
  return { success: true as const };
}

export async function deleteCoupon(id: string) {
  const session = await requirePermission("MANAGE_PROMOTIONS");
  const before = await prisma.coupon.findUnique({ where: { id } });
  await prisma.coupon.delete({ where: { id } });

  await recordAuditLog({
    actorId: session.user.id,
    action: "COUPON_DELETED",
    entityType: "Coupon",
    entityId: id,
    previousValue: before ? { code: before.code, discountType: before.discountType, value: before.value.toString() } : undefined,
  });

  revalidatePath("/admin/coupons");
  return { success: true as const };
}
