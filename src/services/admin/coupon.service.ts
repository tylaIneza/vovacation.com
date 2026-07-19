import { prisma } from "@/lib/prisma";

export async function getAdminCoupons() {
  try {
    return await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  } catch {
    return [];
  }
}

export type AdminCoupon = Awaited<ReturnType<typeof getAdminCoupons>>[number];
