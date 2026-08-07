import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { createSystemGiftCardTx } from "@/services/gift-card.service";
import { EmailService } from "@/lib/email/email-service";
import { siteConfig } from "@/config/site";

const REFERRAL_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const REFERRAL_REWARD_AMOUNT = 10;
const REFERRAL_REWARD_CURRENCY = "USD";

/** Same curated alphabet as generateBookingNumber (booking.service.ts) —
 * excludes visually ambiguous characters (0/O, 1/I/L). Collision is
 * astronomically unlikely at this length; the column is UNIQUE regardless,
 * so a collision surfaces as a constraint error rather than silent data
 * corruption. */
export function generateReferralCode(): string {
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += REFERRAL_CODE_ALPHABET[Math.floor(Math.random() * REFERRAL_CODE_ALPHABET.length)];
  }
  return `VOVA${code}`;
}

/** Looks up the referrer for a referral code entered at signup. Returns
 * null (silently ignored by the caller) rather than throwing — a typo'd or
 * stale referral code shouldn't block registration. */
export async function findReferrerByCode(code: string) {
  if (!code.trim()) return null;
  return prisma.user.findUnique({ where: { referralCode: code.trim().toUpperCase() }, select: { id: true } });
}

/**
 * Grants the referral reward the first (and only — refereeId is unique) time
 * a referred user's booking reaches COMPLETED. Called from
 * completePastBookings() (booking-lifecycle.service.ts), inside the same
 * transaction as the status update, so a reward can never be granted twice
 * or for a booking that didn't actually happen.
 *
 * Both parties are paid out as a system-issued GiftCard (purchaserId null)
 * rather than a separate credit ledger — reuses the same redemption path
 * gift cards already have at checkout instead of inventing a second one.
 */
export async function grantReferralRewardIfEligibleTx(
  tx: Prisma.TransactionClient,
  bookingId: string,
  refereeId: string,
) {
  const referee = await tx.user.findUnique({
    where: { id: refereeId },
    select: { id: true, email: true, firstName: true, referredById: true, referralRewardReceived: true },
  });
  if (!referee?.referredById || referee.referralRewardReceived) return;

  const referrer = await tx.user.findUnique({
    where: { id: referee.referredById },
    select: { id: true, email: true, firstName: true },
  });
  if (!referrer) return;

  const [referrerCard, refereeCard] = await Promise.all([
    createSystemGiftCardTx(tx, referrer.id, REFERRAL_REWARD_AMOUNT, REFERRAL_REWARD_CURRENCY),
    createSystemGiftCardTx(tx, referee.id, REFERRAL_REWARD_AMOUNT, REFERRAL_REWARD_CURRENCY),
  ]);

  await tx.referralReward.create({
    data: {
      referrerId: referrer.id,
      refereeId: referee.id,
      rewardAmount: REFERRAL_REWARD_AMOUNT,
      currency: REFERRAL_REWARD_CURRENCY,
      triggerBookingId: bookingId,
      giftCardId: refereeCard.id,
    },
  });

  // Best-effort — a failed reward email should never roll back the reward
  // itself (same reasoning as every other post-transaction notification in
  // this codebase, e.g. booking confirmation).
  await Promise.all([
    EmailService.sendReferralReward(referrer.email, {
      recipientName: referrer.firstName,
      rewardAmount: REFERRAL_REWARD_AMOUNT,
      currency: REFERRAL_REWARD_CURRENCY,
      giftCardCode: referrerCard.code,
      reason: "referred",
      dashboardUrl: `${siteConfig.url}/dashboard/referrals`,
    }).catch(() => {}),
    EmailService.sendReferralReward(referee.email, {
      recipientName: referee.firstName,
      rewardAmount: REFERRAL_REWARD_AMOUNT,
      currency: REFERRAL_REWARD_CURRENCY,
      giftCardCode: refereeCard.code,
      reason: "referred_by",
      dashboardUrl: `${siteConfig.url}/dashboard/referrals`,
    }).catch(() => {}),
  ]);
}

export async function getReferralStats(userId: string) {
  const [referredCount, rewards] = await Promise.all([
    prisma.user.count({ where: { referredById: userId } }),
    prisma.referralReward.findMany({
      where: { referrerId: userId },
      orderBy: { grantedAt: "desc" },
      select: { id: true, rewardAmount: true, currency: true, grantedAt: true, referee: { select: { firstName: true, lastName: true } } },
    }),
  ]);

  return {
    referredCount,
    rewardsEarned: rewards.length,
    totalEarned: rewards.reduce((sum, r) => sum + r.rewardAmount.toNumber(), 0),
    rewards,
  };
}
