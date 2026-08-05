// @vitest-environment node
// Touches the real dev database (see route.test.ts in api/health for why
// this needs the node environment instead of the project's jsdom default).
import { describe, expect, it, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { lookupAndValidateCoupon } from "./coupon.service";

const TEST_CODE_PREFIX = "VITEST-COUPON-";

async function createTestCoupon(overrides: Partial<Parameters<typeof prisma.coupon.create>[0]["data"]> = {}) {
  const code = `${TEST_CODE_PREFIX}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return prisma.coupon.create({
    data: { code, discountType: "PERCENTAGE", value: 20, active: true, ...overrides },
  });
}

afterAll(async () => {
  await prisma.coupon.deleteMany({ where: { code: { startsWith: TEST_CODE_PREFIX } } });
});

describe("lookupAndValidateCoupon", () => {
  it("returns an error for a code that doesn't exist", async () => {
    const result = await lookupAndValidateCoupon("DOES-NOT-EXIST-XYZ", 100);
    expect(result).toEqual({ success: false, error: "Invalid coupon code" });
  });

  it("applies a valid percentage coupon and computes the discount from the real row", async () => {
    const coupon = await createTestCoupon({ value: 20 });
    const result = await lookupAndValidateCoupon(coupon.code, 100);
    expect(result).toEqual({ success: true, code: coupon.code, discountAmount: 20 });
  });

  it("is case-insensitive on the code", async () => {
    const coupon = await createTestCoupon({ value: 10 });
    const result = await lookupAndValidateCoupon(coupon.code.toLowerCase(), 100);
    expect(result.success).toBe(true);
  });

  it("rejects an inactive coupon stored in the database", async () => {
    const coupon = await createTestCoupon({ active: false });
    const result = await lookupAndValidateCoupon(coupon.code, 100);
    expect(result).toEqual({ success: false, error: expect.stringContaining("no longer active") });
  });

  it("rejects when the subtotal is below the stored minSpend", async () => {
    const coupon = await createTestCoupon({ minSpend: 500 });
    const result = await lookupAndValidateCoupon(coupon.code, 100);
    expect(result.success).toBe(false);
  });

  it("caps the discount at the stored maxDiscount", async () => {
    const coupon = await createTestCoupon({ value: 50, maxDiscount: 10 });
    const result = await lookupAndValidateCoupon(coupon.code, 100); // 50% of 100 = 50, capped to 10
    expect(result).toEqual({ success: true, code: coupon.code, discountAmount: 10 });
  });
});
