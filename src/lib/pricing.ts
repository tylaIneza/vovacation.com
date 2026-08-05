/**
 * Server-authoritative checkout pricing. The client never sends a total —
 * every number here is (re)computed from the room's stored price and, for
 * a coupon, the actual Coupon row (see coupon.service.ts) — see
 * createBooking() in booking.actions.ts, which calls these functions itself
 * rather than trusting whatever breakdown the client last displayed.
 *
 * Tax rate / service fee / cleaning fee are platform-wide defaults, not yet
 * configurable per property — there's no schema field for that today, and
 * adding one is a larger change than this pass (see the coupon minSpend/
 * maxDiscount migration for the one schema change actually made here).
 */
export const TAX_RATE = 0.1; // occupancy tax
export const SERVICE_FEE_RATE = 0.05; // platform service fee
export const CLEANING_FEE_FLAT = 25; // flat per-stay cleaning fee, in the room's currency

export interface CouponRecord {
  discountType: "PERCENTAGE" | "FIXED";
  value: number;
  minSpend: number | null;
  maxDiscount: number | null;
  active: boolean;
  expiryDate: Date | null;
}

export interface PriceBreakdown {
  subtotal: number;
  taxAmount: number;
  serviceFee: number;
  cleaningFee: number;
  discountAmount: number;
  grandTotal: number;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeSubtotal(pricePerNight: number, nights: number): number {
  return round2(pricePerNight * nights);
}

/** True only when the coupon can be applied to a booking of this subtotal, right now. */
export function validateCoupon(
  coupon: CouponRecord,
  subtotal: number,
  now = new Date(),
): { valid: true } | { valid: false; error: string } {
  if (!coupon.active) return { valid: false, error: "This coupon is no longer active" };
  if (coupon.expiryDate && coupon.expiryDate < now) return { valid: false, error: "This coupon has expired" };
  if (coupon.minSpend != null && subtotal < coupon.minSpend) {
    return { valid: false, error: `This coupon requires a minimum spend of ${coupon.minSpend}` };
  }
  return { valid: true };
}

/** Assumes the coupon has already passed validateCoupon() — never discounts more than the subtotal itself. */
export function computeDiscountAmount(coupon: CouponRecord, subtotal: number): number {
  const rawDiscount = coupon.discountType === "PERCENTAGE" ? subtotal * (coupon.value / 100) : coupon.value;
  const capped = coupon.maxDiscount != null ? Math.min(rawDiscount, coupon.maxDiscount) : rawDiscount;
  return round2(Math.min(capped, subtotal));
}

/**
 * The full checkout breakdown — subtotal, taxes, fees, discount, grand
 * total. Takes a plain, already-validated discountAmount rather than a
 * coupon row: looking a code up, validating it, and computing its discount
 * is coupon.service.ts's job (lookupAndValidateCoupon) — this function's
 * only job is the tax/fee math, so it's usable whether or not a coupon is
 * involved at all.
 */
export function computeBookingPrice(pricePerNight: number, nights: number, discountAmount = 0): PriceBreakdown {
  const subtotal = computeSubtotal(pricePerNight, nights);
  const taxAmount = round2(subtotal * TAX_RATE);
  const serviceFee = round2(subtotal * SERVICE_FEE_RATE);
  const cleaningFee = CLEANING_FEE_FLAT;
  const clampedDiscount = round2(Math.min(Math.max(0, discountAmount), subtotal));
  const grandTotal = round2(Math.max(0, subtotal + taxAmount + serviceFee + cleaningFee - clampedDiscount));

  return { subtotal, taxAmount, serviceFee, cleaningFee, discountAmount: clampedDiscount, grandTotal };
}
