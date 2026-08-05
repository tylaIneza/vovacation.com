import { prisma } from "@/lib/prisma";
import type { Coupon } from "@prisma/client";
import { validateCoupon, computeDiscountAmount, type CouponRecord } from "@/lib/pricing";

function toCouponRecord(coupon: Coupon): CouponRecord {
  return {
    discountType: coupon.discountType,
    value: coupon.value.toNumber(),
    minSpend: coupon.minSpend ? coupon.minSpend.toNumber() : null,
    maxDiscount: coupon.maxDiscount ? coupon.maxDiscount.toNumber() : null,
    active: coupon.active,
    expiryDate: coupon.expiryDate,
  };
}

export type CouponApplyResult =
  | { success: true; code: string; discountAmount: number }
  | { success: false; error: string };

/**
 * Looks up a coupon by code and validates it against the given subtotal —
 * shared by the customer-facing "Apply coupon" action (a preview, purely
 * for display) and createBooking() in booking.actions.ts, which calls this
 * again itself right before charging the card. The client's previewed
 * discount is never trusted for the actual charge.
 */
export async function lookupAndValidateCoupon(code: string, subtotal: number): Promise<CouponApplyResult> {
  const coupon = await prisma.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!coupon) return { success: false, error: "Invalid coupon code" };

  const record = toCouponRecord(coupon);
  const validation = validateCoupon(record, subtotal);
  if (!validation.valid) return { success: false, error: validation.error };

  return { success: true, code: coupon.code, discountAmount: computeDiscountAmount(record, subtotal) };
}
