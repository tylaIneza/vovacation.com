"use server";

import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { recordAuditLog } from "@/lib/audit-log";
import { logger } from "@/lib/logger";
import type { ConsentValue } from "@/lib/analytics/posthog-client";

/**
 * Anonymous visitors already get a durable record via the `cookie_consent`
 * cookie itself (see cookie-consent-banner.tsx) — this only adds the
 * timestamped, immutable audit-trail entry for visitors who are signed in,
 * which is what "consent logging" (Section 16) actually needs on top of
 * the cookie.
 */
export async function recordCookieConsent(value: ConsentValue) {
  const session = await auth();
  if (!session?.user) return { success: true as const };

  await recordAuditLog({
    actorId: session.user.id,
    action: value === "accepted" ? "COOKIE_CONSENT_ACCEPTED" : "COOKIE_CONSENT_REJECTED",
    entityType: "User",
    entityId: session.user.id,
  });

  return { success: true as const };
}

export async function updateMarketingPreference(optIn: boolean) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const before = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { marketingOptIn: true },
  });
  if (before?.marketingOptIn === optIn) return { success: true as const };

  await prisma.user.update({
    where: { id: session.user.id },
    data: { marketingOptIn: optIn, marketingOptInAt: new Date() },
  });

  await recordAuditLog({
    actorId: session.user.id,
    action: "MARKETING_PREFERENCE_UPDATED",
    entityType: "User",
    entityId: session.user.id,
    previousValue: { marketingOptIn: before?.marketingOptIn ?? false },
    newValue: { marketingOptIn: optIn },
  });

  return { success: true as const };
}

/**
 * GDPR Article 20 (data portability) — a self-contained snapshot of
 * everything this account owns, for the user to download as JSON.
 * Deliberately excludes internal-only fields (passwordHash,
 * twoFactorSecret, stripeCustomerId) and raw payment instrument data —
 * SavedPaymentMethod only ever stores brand/last4/expiry (see Section 63's
 * SetupIntent vaulting), never a full card number, so including those
 * fields here isn't a card-data handling risk.
 */
export async function exportMyData() {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const userId = session.user.id;

  const [
    user,
    bookings,
    experienceBookings,
    reviews,
    wishlist,
    savedPaymentMethods,
    loyaltyTransactions,
    giftCardsPurchased,
    referralStats,
    payments,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        businessName: true,
        marketingOptIn: true,
        marketingOptInAt: true,
        termsAcceptedAt: true,
        referralCode: true,
        loyaltyPointsBalance: true,
        createdAt: true,
        profile: true,
      },
    }),
    prisma.booking.findMany({
      where: { userId },
      select: {
        id: true,
        bookingNumber: true,
        status: true,
        checkInDate: true,
        checkOutDate: true,
        totalAmount: true,
        currency: true,
        createdAt: true,
      },
    }),
    prisma.experienceBooking.findMany({
      where: { userId },
      select: { id: true, status: true, participants: true, totalAmount: true, currency: true, createdAt: true },
    }),
    prisma.review.findMany({
      where: { userId },
      select: { id: true, rating: true, comment: true, createdAt: true, propertyId: true },
    }),
    prisma.wishlist.findMany({ where: { userId }, select: { propertyId: true, createdAt: true } }),
    prisma.savedPaymentMethod.findMany({
      where: { userId },
      select: { brand: true, last4: true, expMonth: true, expYear: true, isDefault: true, createdAt: true },
    }),
    prisma.loyaltyTransaction.findMany({
      where: { userId },
      select: { points: true, type: true, reason: true, createdAt: true },
    }),
    prisma.giftCard.findMany({
      where: { purchaserId: userId },
      select: { code: true, initialValue: true, balance: true, currency: true, createdAt: true },
    }),
    prisma.referralReward.findMany({
      where: { OR: [{ referrerId: userId }, { refereeId: userId }] },
      select: { referrerId: true, refereeId: true, rewardAmount: true, currency: true, grantedAt: true },
    }),
    prisma.payment.findMany({
      where: { userId },
      select: { id: true, amount: true, currency: true, status: true, provider: true, createdAt: true },
    }),
  ]);

  if (!user) return { success: false as const, error: "Account not found" };

  await recordAuditLog({
    actorId: userId,
    action: "DATA_EXPORT_REQUESTED",
    entityType: "User",
    entityId: userId,
  });

  return {
    success: true as const,
    data: {
      exportedAt: new Date().toISOString(),
      account: user,
      bookings,
      experienceBookings,
      reviews,
      wishlist,
      savedPaymentMethods,
      loyaltyTransactions,
      giftCardsPurchased,
      referralActivity: referralStats,
      payments,
    },
  };
}

/**
 * Soft-deletes + anonymizes the account (GDPR Article 17). Financial and
 * booking records (Booking, Payment, Review, Refund, ...) are deliberately
 * PRESERVED, not deleted — standard practice for accounting/legal
 * retention is to strip identity, not the transaction history itself; see
 * docs/Privacy.md. Blocks deletion outright when doing so would strand an
 * active reservation or a live listing rather than silently orphaning it.
 */
export async function requestAccountDeletion() {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const userId = session.user.id;

  const [activeBooking, activeProperty] = await Promise.all([
    prisma.booking.findFirst({
      where: { userId, status: { in: ["PENDING", "CONFIRMED"] }, checkInDate: { gte: new Date() } },
      select: { id: true },
    }),
    prisma.property.findFirst({
      where: { ownerId: userId, status: "APPROVED", deletedAt: null },
      select: { id: true },
    }),
  ]);

  if (activeBooking) {
    return {
      success: false as const,
      error: "You have an upcoming booking. Please cancel or complete it before deleting your account.",
    };
  }
  if (activeProperty) {
    return {
      success: false as const,
      error: "You have an active property listing. Please unpublish or transfer it before deleting your account.",
    };
  }

  const savedMethods = await prisma.savedPaymentMethod.findMany({
    where: { userId },
    select: { id: true, stripePaymentMethodId: true },
  });

  for (const method of savedMethods) {
    try {
      await stripe.paymentMethods.detach(method.stripePaymentMethodId);
    } catch (error) {
      logger.warn("privacy.stripe_detach_failed", { userId, paymentMethodId: method.id, error: String(error) });
    }
  }

  await prisma.$transaction([
    prisma.savedPaymentMethod.deleteMany({ where: { userId } }),
    prisma.wishlist.deleteMany({ where: { userId } }),
    prisma.user.update({
      where: { id: userId },
      data: {
        firstName: "Deleted",
        lastName: "User",
        email: `deleted-${userId}@deleted.vovacation.com`,
        passwordHash: null,
        phone: null,
        avatar: null,
        businessName: null,
        twoFactorEnabled: false,
        twoFactorSecret: null,
        marketingOptIn: false,
        marketingOptInAt: new Date(),
        deletedAt: new Date(),
      },
    }),
  ]);

  await recordAuditLog({
    actorId: userId,
    action: "ACCOUNT_DELETION_REQUESTED",
    entityType: "User",
    entityId: userId,
  });

  await signOut({ redirect: false });

  return { success: true as const };
}
