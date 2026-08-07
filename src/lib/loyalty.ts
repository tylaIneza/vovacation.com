/**
 * Pure, no-I/O loyalty math — kept separate from services/loyalty.service.ts
 * (which pulls in Prisma) specifically so a "use client" component can
 * import redemption math without dragging server-only modules (mariadb)
 * into the browser bundle. See checkout-form.tsx.
 */

/** 1 point per $1 of the total actually paid. */
export const LOYALTY_EARN_RATE_PER_DOLLAR = 1;
/** 100 points redeem for $5 of checkout credit. */
export const LOYALTY_POINTS_PER_REDEMPTION_UNIT = 100;
export const LOYALTY_REDEMPTION_UNIT_VALUE = 5;
/** Below this, redemption isn't offered at checkout — avoids a $0.05
 * "discount" for a handful of points. */
export const LOYALTY_MIN_REDEEMABLE_POINTS = LOYALTY_POINTS_PER_REDEMPTION_UNIT;

export function pointsToDollars(points: number): number {
  return Math.floor(points / LOYALTY_POINTS_PER_REDEMPTION_UNIT) * LOYALTY_REDEMPTION_UNIT_VALUE;
}

/** The largest whole redemption unit (100-point increments) that doesn't
 * exceed the guest's balance — redemption is always in whole units so the
 * ledger never has to represent a fractional dollar-per-point rate. */
export function maxRedeemablePoints(balance: number): number {
  return Math.floor(balance / LOYALTY_POINTS_PER_REDEMPTION_UNIT) * LOYALTY_POINTS_PER_REDEMPTION_UNIT;
}
