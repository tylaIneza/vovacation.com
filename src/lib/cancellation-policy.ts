import { differenceInCalendarDays } from "date-fns";
import type { CancellationPolicyTier } from "@prisma/client";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export interface CancellationPolicyRule {
  label: string;
  description: string;
  /** Returns the refund percentage (0-100) for a cancellation made this many
   * full calendar days before check-in. */
  refundPercentAt: (daysUntilCheckIn: number) => number;
}

export const CANCELLATION_POLICIES: Record<CancellationPolicyTier, CancellationPolicyRule> = {
  FLEXIBLE: {
    label: "Flexible",
    description: "Full refund up to 24 hours before check-in. No refund after that.",
    refundPercentAt: (days) => (days >= 1 ? 100 : 0),
  },
  MODERATE: {
    label: "Moderate",
    description: "Full refund up to 5 days before check-in, 50% refund after that. No refund once the stay has started.",
    refundPercentAt: (days) => (days >= 5 ? 100 : days >= 0 ? 50 : 0),
  },
  STRICT: {
    label: "Strict",
    description: "50% refund up to 7 days before check-in. No refund after that.",
    refundPercentAt: (days) => (days >= 7 ? 50 : 0),
  },
};

export interface RefundComputation {
  tier: CancellationPolicyTier;
  daysUntilCheckIn: number;
  refundPercent: number;
  refundAmount: number;
}

/** The single source of truth for "how much comes back" on a cancellation —
 * used both to show the guest a real number before they confirm, and by
 * cancelBooking() for the actual Stripe refund amount. Both call sites must
 * use this, not their own copy, or the number a guest is shown could drift
 * from what they actually get back. */
export function computeRefund(
  tier: CancellationPolicyTier,
  totalAmount: number,
  checkInDate: Date,
  now: Date = new Date(),
): RefundComputation {
  const daysUntilCheckIn = differenceInCalendarDays(checkInDate, now);
  const refundPercent = CANCELLATION_POLICIES[tier].refundPercentAt(daysUntilCheckIn);
  const refundAmount = round2((totalAmount * refundPercent) / 100);
  return { tier, daysUntilCheckIn, refundPercent, refundAmount };
}
