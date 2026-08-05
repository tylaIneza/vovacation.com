"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/authorization";
import { couponSchema, type CouponInput } from "@/features/admin/schemas-content";

function firstError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? fallback;
  }
  return fallback;
}

export async function createCoupon(input: CouponInput) {
  await requirePermission("MANAGE_PROMOTIONS");
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.coupon.findUnique({ where: { code: parsed.data.code } });
  if (existing) return { success: false as const, error: "That code already exists" };

  await prisma.coupon.create({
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

  revalidatePath("/admin/coupons");
  return { success: true as const };
}

export async function updateCoupon(id: string, input: CouponInput) {
  await requirePermission("MANAGE_PROMOTIONS");
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error, "Invalid input") };

  const existing = await prisma.coupon.findFirst({ where: { code: parsed.data.code, NOT: { id } } });
  if (existing) return { success: false as const, error: "That code already exists" };

  await prisma.coupon.update({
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

  revalidatePath("/admin/coupons");
  return { success: true as const };
}

export async function deleteCoupon(id: string) {
  await requirePermission("MANAGE_PROMOTIONS");
  await prisma.coupon.delete({ where: { id } });
  revalidatePath("/admin/coupons");
  return { success: true as const };
}
