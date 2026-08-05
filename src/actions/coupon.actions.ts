"use server";

import { auth } from "@/lib/auth";
import { lookupAndValidateCoupon } from "@/services/coupon.service";

/** Customer-facing coupon preview at checkout — see createBooking() in booking.actions.ts for the authoritative re-check before payment. */
export async function applyCouponCode(code: string, subtotal: number) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };
  if (!code.trim()) return { success: false as const, error: "Enter a coupon code" };

  return lookupAndValidateCoupon(code, subtotal);
}
