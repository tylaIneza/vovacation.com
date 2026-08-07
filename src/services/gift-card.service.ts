import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { EmailService } from "@/lib/email/email-service";
import { logger } from "@/lib/logger";
import { GIFT_CARD_DENOMINATIONS } from "@/lib/gift-cards";

export { GIFT_CARD_DENOMINATIONS };

const GIFT_CARD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateGiftCardCode(): string {
  const group = () => {
    let s = "";
    for (let i = 0; i < 4; i++) s += GIFT_CARD_ALPHABET[Math.floor(Math.random() * GIFT_CARD_ALPHABET.length)];
    return s;
  };
  return `GIFT-${group()}-${group()}`;
}

export interface PurchaseGiftCardInput {
  purchaserId: string;
  amount: number;
  currency?: string;
  recipientEmail?: string;
  recipientName?: string;
  message?: string;
}

/** Creates the GiftCard row for a real (paid) purchase. The actual charge
 * happens via Stripe Checkout in gift-card.actions.ts — this only persists
 * the card once payment is confirmed (mirrors how Booking/Payment are
 * created before the Stripe session, then activated by the webhook; a gift
 * card has no "room" to hold, so there's nothing to reserve, and it's
 * created directly on webhook confirmation instead — see the webhook route). */
export async function createPurchasedGiftCard(input: PurchaseGiftCardInput) {
  return prisma.giftCard.create({
    data: {
      code: generateGiftCardCode(),
      initialValue: input.amount,
      balance: input.amount,
      currency: input.currency ?? "USD",
      purchaserId: input.purchaserId,
      recipientEmail: input.recipientEmail,
      recipientName: input.recipientName,
      message: input.message,
      status: "ACTIVE",
    },
  });
}

/** System-issued card (referral rewards) — no purchaser, no Stripe charge,
 * delivered straight to the recipient's own account. Must run inside the
 * same transaction as whatever granted it (see referral.service.ts) so the
 * reward and the spendable balance it represents are never created without
 * each other. */
export async function createSystemGiftCardTx(
  tx: Prisma.TransactionClient,
  recipientUserId: string,
  amount: number,
  currency = "USD",
) {
  const user = await tx.user.findUniqueOrThrow({ where: { id: recipientUserId }, select: { email: true } });
  return tx.giftCard.create({
    data: {
      code: generateGiftCardCode(),
      initialValue: amount,
      balance: amount,
      currency,
      purchaserId: null,
      recipientEmail: user.email,
      status: "ACTIVE",
    },
  });
}

export async function getGiftCardByCode(code: string) {
  return prisma.giftCard.findUnique({ where: { code: code.trim().toUpperCase() } });
}

export interface GiftCardValidationResult {
  success: true;
  giftCard: { id: string; code: string; balance: number; currency: string };
}
export interface GiftCardValidationError {
  success: false;
  error: string;
}

/** Same "never trust the client's preview" rule as coupons
 * (lookupAndValidateCoupon in coupon.service.ts) — this is called again
 * server-side at actual checkout, not just when the guest first enters the
 * code. Currency must match the booking's currency; this app doesn't
 * convert a gift card's stored balance across currencies (see
 * exchange-rate.service.ts's own docs on where conversion is and isn't
 * trusted for a real charge). */
export async function lookupAndValidateGiftCard(
  code: string,
  requiredCurrency: string,
): Promise<GiftCardValidationResult | GiftCardValidationError> {
  const giftCard = await getGiftCardByCode(code);
  if (!giftCard) return { success: false, error: "Gift card code not found" };
  if (giftCard.status !== "ACTIVE") return { success: false, error: "This gift card is no longer active" };
  if (giftCard.balance.toNumber() <= 0) return { success: false, error: "This gift card has no remaining balance" };
  if (giftCard.currency !== requiredCurrency) {
    return { success: false, error: `This gift card is in ${giftCard.currency}, but this booking is in ${requiredCurrency}` };
  }
  return {
    success: true,
    giftCard: { id: giftCard.id, code: giftCard.code, balance: giftCard.balance.toNumber(), currency: giftCard.currency },
  };
}

/** Applies up to `amount` from a gift card's balance to a booking, inside
 * the caller's transaction. Returns the amount actually applied (capped at
 * the card's remaining balance) so the caller can compute what's still due
 * on the actual Stripe charge. */
export async function redeemGiftCardTx(
  tx: Prisma.TransactionClient,
  giftCardId: string,
  amount: number,
  target: { bookingId?: string; experienceBookingId?: string },
) {
  const giftCard = await tx.giftCard.findUniqueOrThrow({ where: { id: giftCardId } });
  const applied = Math.min(amount, giftCard.balance.toNumber());
  if (applied <= 0) return 0;

  const remaining = Math.round((giftCard.balance.toNumber() - applied) * 100) / 100;

  await tx.giftCard.update({
    where: { id: giftCardId },
    data: { balance: remaining, status: remaining <= 0 ? "DEPLETED" : "ACTIVE" },
  });

  await tx.giftCardRedemption.create({
    data: { giftCardId, amount: applied, bookingId: target.bookingId, experienceBookingId: target.experienceBookingId },
  });

  return applied;
}

export interface ConfirmGiftCardPurchaseInput {
  purchaserId: string;
  purchaserName: string;
  purchaserEmail: string;
  amount: number;
  currency: string;
  recipientEmail?: string;
  recipientName?: string;
  message?: string;
}

/** Called from the Stripe webhook once checkout.session.completed fires for
 * a gift-card purchase — see purchaseGiftCard() in gift-card.actions.ts for
 * why the GiftCard row doesn't exist until payment is actually confirmed. */
export async function confirmGiftCardPurchase(input: ConfirmGiftCardPurchaseInput) {
  const isGift = Boolean(input.recipientEmail && input.recipientEmail !== input.purchaserEmail);
  const giftCard = await createPurchasedGiftCard({
    purchaserId: input.purchaserId,
    amount: input.amount,
    currency: input.currency,
    recipientEmail: isGift ? input.recipientEmail : input.purchaserEmail,
    recipientName: isGift ? input.recipientName : undefined,
    message: input.message,
  });

  logger.info("gift_card.purchased", { giftCardId: giftCard.id, amount: input.amount, currency: input.currency, isGift });

  await EmailService.sendGiftCardDelivery(giftCard.recipientEmail ?? input.purchaserEmail, {
    recipientName: isGift ? (input.recipientName || "there") : input.purchaserName,
    purchaserName: isGift ? input.purchaserName : undefined,
    amount: input.amount,
    currency: input.currency,
    code: giftCard.code,
    message: input.message,
  }).catch((error) => {
    logger.warn("gift_card.delivery_email_failed", { giftCardId: giftCard.id, error: error instanceof Error ? error.message : String(error) });
  });

  return giftCard;
}

export async function getUserGiftCards(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });

  const [purchased, received] = await Promise.all([
    prisma.giftCard.findMany({ where: { purchaserId: userId }, orderBy: { createdAt: "desc" } }),
    prisma.giftCard.findMany({
      where: { recipientEmail: user.email, purchaserId: { not: userId } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { purchased, received };
}
