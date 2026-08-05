import { describe, expect, it } from "vitest";
import { computeBookingPrice, computeSubtotal, validateCoupon, computeDiscountAmount, type CouponRecord } from "./pricing";

const PERCENTAGE_COUPON: CouponRecord = {
  discountType: "PERCENTAGE",
  value: 20,
  minSpend: null,
  maxDiscount: null,
  active: true,
  expiryDate: null,
};

const FIXED_COUPON: CouponRecord = {
  discountType: "FIXED",
  value: 50,
  minSpend: null,
  maxDiscount: null,
  active: true,
  expiryDate: null,
};

describe("computeSubtotal", () => {
  it("multiplies price by nights and rounds to 2 decimals", () => {
    expect(computeSubtotal(100, 3)).toBe(300);
    expect(computeSubtotal(33.33, 3)).toBe(99.99);
  });
});

describe("computeBookingPrice", () => {
  it("computes subtotal, tax, service fee, cleaning fee, and grand total with no discount", () => {
    const price = computeBookingPrice(100, 3); // subtotal = 300
    expect(price.subtotal).toBe(300);
    expect(price.taxAmount).toBe(30); // 10%
    expect(price.serviceFee).toBe(15); // 5%
    expect(price.cleaningFee).toBe(25);
    expect(price.discountAmount).toBe(0);
    expect(price.grandTotal).toBe(300 + 30 + 15 + 25);
  });

  it("subtracts a given discount amount from the grand total only, not from tax/fees", () => {
    const price = computeBookingPrice(100, 3, 60); // subtotal 300, discount 60
    expect(price.discountAmount).toBe(60);
    expect(price.taxAmount).toBe(30);
    expect(price.grandTotal).toBe(300 + 30 + 15 + 25 - 60);
  });

  it("never lets the discount exceed the subtotal, even if a caller passes a huge number", () => {
    const price = computeBookingPrice(50, 1, 10_000); // subtotal 50
    expect(price.discountAmount).toBe(50);
    expect(price.grandTotal).toBeGreaterThanOrEqual(0);
  });

  it("never lets a negative discount increase the total", () => {
    const price = computeBookingPrice(100, 1, -50);
    expect(price.discountAmount).toBe(0);
  });

  it("rounds to 2 decimal places", () => {
    const price = computeBookingPrice(33.33, 3); // subtotal 99.99
    expect(price.subtotal).toBe(99.99);
    expect(Number.isInteger(price.taxAmount * 100)).toBe(true);
  });
});

describe("validateCoupon", () => {
  it("rejects an inactive coupon", () => {
    const result = validateCoupon({ ...PERCENTAGE_COUPON, active: false }, 100);
    expect(result).toEqual({ valid: false, error: expect.stringContaining("no longer active") });
  });

  it("rejects an expired coupon", () => {
    const expired = { ...PERCENTAGE_COUPON, expiryDate: new Date("2020-01-01") };
    const result = validateCoupon(expired, 100, new Date("2026-01-01"));
    expect(result.valid).toBe(false);
  });

  it("accepts a coupon whose expiry is in the future", () => {
    const notExpired = { ...PERCENTAGE_COUPON, expiryDate: new Date("2030-01-01") };
    expect(validateCoupon(notExpired, 100, new Date("2026-01-01"))).toEqual({ valid: true });
  });

  it("rejects when the booking subtotal is below minSpend", () => {
    const minSpendCoupon = { ...PERCENTAGE_COUPON, minSpend: 200 };
    const result = validateCoupon(minSpendCoupon, 150);
    expect(result.valid).toBe(false);
  });

  it("accepts when the booking subtotal meets minSpend exactly", () => {
    const minSpendCoupon = { ...PERCENTAGE_COUPON, minSpend: 200 };
    expect(validateCoupon(minSpendCoupon, 200)).toEqual({ valid: true });
  });
});

describe("computeDiscountAmount", () => {
  it("computes a plain percentage discount", () => {
    expect(computeDiscountAmount(PERCENTAGE_COUPON, 100)).toBe(20);
  });

  it("computes a plain fixed discount", () => {
    expect(computeDiscountAmount(FIXED_COUPON, 1000)).toBe(50);
  });

  it("caps a percentage coupon's discount at maxDiscount", () => {
    const cappedCoupon: CouponRecord = { ...PERCENTAGE_COUPON, value: 50, maxDiscount: 20 };
    expect(computeDiscountAmount(cappedCoupon, 200)).toBe(20); // 50% of 200 = 100, capped to 20
  });

  it("never discounts more than the subtotal itself for a huge fixed coupon", () => {
    const hugeCoupon: CouponRecord = { ...FIXED_COUPON, value: 10_000 };
    expect(computeDiscountAmount(hugeCoupon, 50)).toBe(50);
  });
});
