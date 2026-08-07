import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  LOYALTY_EARN_RATE_PER_DOLLAR,
  LOYALTY_POINTS_PER_REDEMPTION_UNIT,
  LOYALTY_REDEMPTION_UNIT_VALUE,
  LOYALTY_MIN_REDEEMABLE_POINTS,
  pointsToDollars,
  maxRedeemablePoints,
} from "@/lib/loyalty";

export {
  LOYALTY_EARN_RATE_PER_DOLLAR,
  LOYALTY_POINTS_PER_REDEMPTION_UNIT,
  LOYALTY_REDEMPTION_UNIT_VALUE,
  LOYALTY_MIN_REDEEMABLE_POINTS,
  pointsToDollars,
  maxRedeemablePoints,
};

/**
 * Awards points for a completed stay, inside the caller's transaction (see
 * booking-lifecycle.service.ts's completePastBookings — this only runs once
 * a stay has actually happened, not at payment time, matching how a real
 * loyalty program avoids paying out points on a booking that gets
 * cancelled before check-in).
 */
/**
 * bookingId links to the stays Booking table specifically (a real foreign
 * key — see the schema) — there's no equivalent column for
 * ExperienceBooking, so points earned from a completed experience are
 * passed with bookingId omitted and the reference folded into `reason`
 * instead of a second nullable FK column for a purely-cosmetic audit link.
 */
export async function earnLoyaltyPointsTx(
  tx: Prisma.TransactionClient,
  userId: string,
  amountPaid: number,
  reason: string,
  bookingId?: string,
) {
  const points = Math.floor(amountPaid * LOYALTY_EARN_RATE_PER_DOLLAR);
  if (points <= 0) return;

  await tx.loyaltyTransaction.create({
    data: { userId, points, type: "EARNED", bookingId, reason },
  });
  await tx.user.update({ where: { id: userId }, data: { loyaltyPointsBalance: { increment: points } } });
}

export interface LoyaltyRedemptionResult {
  success: true;
  pointsRedeemed: number;
  dollarValue: number;
}
export interface LoyaltyRedemptionError {
  success: false;
  error: string;
}

/**
 * Redeems points at checkout, inside the caller's transaction. Re-reads the
 * balance from the DB rather than trusting whatever the client last saw —
 * same "never trust a client preview for the actual charge" rule as coupons
 * and gift cards (see coupon.service.ts / gift-card.service.ts).
 */
export async function redeemLoyaltyPointsTx(
  tx: Prisma.TransactionClient,
  userId: string,
  requestedPoints: number,
  bookingId: string,
): Promise<LoyaltyRedemptionResult | LoyaltyRedemptionError> {
  if (requestedPoints <= 0 || requestedPoints % LOYALTY_POINTS_PER_REDEMPTION_UNIT !== 0) {
    return { success: false, error: `Points must be redeemed in multiples of ${LOYALTY_POINTS_PER_REDEMPTION_UNIT}` };
  }

  const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { loyaltyPointsBalance: true } });
  if (requestedPoints > user.loyaltyPointsBalance) {
    return { success: false, error: "You don't have enough points for this redemption" };
  }

  await tx.loyaltyTransaction.create({
    data: { userId, points: -requestedPoints, type: "REDEEMED", bookingId, reason: "Redeemed at checkout" },
  });
  await tx.user.update({ where: { id: userId }, data: { loyaltyPointsBalance: { decrement: requestedPoints } } });

  return { success: true, pointsRedeemed: requestedPoints, dollarValue: pointsToDollars(requestedPoints) };
}

export async function getLoyaltyHistory(userId: string, take = 20) {
  const [balance, transactions] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { loyaltyPointsBalance: true } }),
    prisma.loyaltyTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
    }),
  ]);
  return { balance: balance?.loyaltyPointsBalance ?? 0, transactions };
}
