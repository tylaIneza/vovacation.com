import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

/**
 * Rule-based fraud signals, not machine learning — each rule below is a
 * plain, auditable condition an admin can read and reason about. Real
 * fraud tooling would layer device fingerprinting, IP reputation, and a
 * trained model on top of this; none of that exists here, so this only
 * catches the patterns cheaply visible from booking/referral/redemption
 * timing already in our own data.
 *
 * Idempotent: before creating a flag, each rule checks for an existing
 * OPEN flag with the same reason on the same booking/user, so running the
 * scan repeatedly (it's wired into the daily cron — see
 * app/api/cron/fraud-scan/route.ts — and can also be triggered on demand
 * from the admin dashboard) doesn't spam duplicate flags for the same
 * underlying signal.
 */

const RAPID_BOOKING_WINDOW_MS = 60 * 60 * 1000;
const RAPID_BOOKING_THRESHOLD = 3;
const RAPID_BOOKING_LOOKBACK_HOURS = 24;

const QUICK_CANCEL_WINDOW_MS = 10 * 60 * 1000;
const QUICK_CANCEL_MIN_AMOUNT = 300;
const QUICK_CANCEL_LOOKBACK_HOURS = 24;

const REFERRAL_FARMING_THRESHOLD = 5;
const REFERRAL_FARMING_WINDOW_HOURS = 24;

/** Batched replacement for what used to be a per-candidate
 * `findFirst` inside each scan's loop (one query per user/booking
 * checked) — one query up front per scan instead, keyed by whichever id
 * field that scan uses. */
async function getAlreadyFlaggedUserIds(reason: string, userIds: string[]): Promise<Set<string>> {
  if (userIds.length === 0) return new Set();
  const rows = await prisma.fraudFlag.findMany({
    where: { status: "OPEN", reason, userId: { in: userIds } },
    select: { userId: true },
  });
  return new Set(rows.map((r) => r.userId).filter((id): id is string => id !== null));
}

async function getAlreadyFlaggedBookingIds(reason: string, bookingIds: string[]): Promise<Set<string>> {
  if (bookingIds.length === 0) return new Set();
  const rows = await prisma.fraudFlag.findMany({
    where: { status: "OPEN", reason, bookingId: { in: bookingIds } },
    select: { bookingId: true },
  });
  return new Set(rows.map((r) => r.bookingId).filter((id): id is string => id !== null));
}

/** Same user creating several bookings in a tight window — a common
 * card-testing / bulk-fraud pattern (trying a stolen card against several
 * bookings quickly to see which succeed). */
async function scanRapidRepeatBookings(): Promise<number> {
  const since = new Date(Date.now() - RAPID_BOOKING_LOOKBACK_HOURS * 60 * 60 * 1000);
  const bookings = await prisma.booking.findMany({
    where: { createdAt: { gte: since } },
    select: { id: true, userId: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  const byUser = new Map<string, Date[]>();
  for (const booking of bookings) {
    const list = byUser.get(booking.userId) ?? [];
    list.push(booking.createdAt);
    byUser.set(booking.userId, list);
  }

  const reason = `${RAPID_BOOKING_THRESHOLD}+ bookings within 1 hour`;
  const candidateUserIds = Array.from(byUser.entries())
    .filter(([, timestamps]) => timestamps.length >= RAPID_BOOKING_THRESHOLD)
    .map(([userId]) => userId);
  const alreadyFlagged = await getAlreadyFlaggedUserIds(reason, candidateUserIds);

  let created = 0;
  for (const [userId, timestamps] of byUser) {
    if (timestamps.length < RAPID_BOOKING_THRESHOLD || alreadyFlagged.has(userId)) continue;

    for (let i = 0; i + RAPID_BOOKING_THRESHOLD - 1 < timestamps.length; i++) {
      const windowStart = timestamps[i].getTime();
      const windowEnd = timestamps[i + RAPID_BOOKING_THRESHOLD - 1].getTime();
      if (windowEnd - windowStart > RAPID_BOOKING_WINDOW_MS) continue;

      await prisma.fraudFlag.create({
        data: {
          userId,
          reason,
          severity: "MEDIUM",
          metadata: { bookingCount: timestamps.length, windowStart, windowEnd },
        },
      });
      created++;
      break;
    }
  }
  return created;
}

/** A high-value booking cancelled minutes after it was made. There's no
 * dedicated "cancelledAt" column, so booking.updatedAt is used as a proxy
 * for when the CANCELLED transition happened — imprecise if the row was
 * touched for an unrelated reason after cancelling, but cancelBooking()
 * only ever updates status (and, inside the same transaction, payment/
 * refund rows) so in practice updatedAt does track the cancellation. */
async function scanQuickHighValueCancellations(): Promise<number> {
  const since = new Date(Date.now() - QUICK_CANCEL_LOOKBACK_HOURS * 60 * 60 * 1000);
  const bookings = await prisma.booking.findMany({
    where: { status: "CANCELLED", updatedAt: { gte: since }, totalAmount: { gte: QUICK_CANCEL_MIN_AMOUNT } },
    select: { id: true, userId: true, totalAmount: true, currency: true, createdAt: true, updatedAt: true },
  });

  const reason = "High-value booking cancelled within 10 minutes of creation";
  const candidateBookingIds = bookings
    .filter((b) => b.updatedAt.getTime() - b.createdAt.getTime() <= QUICK_CANCEL_WINDOW_MS)
    .map((b) => b.id);
  const alreadyFlagged = await getAlreadyFlaggedBookingIds(reason, candidateBookingIds);

  let created = 0;
  for (const booking of bookings) {
    const gapMs = booking.updatedAt.getTime() - booking.createdAt.getTime();
    if (gapMs > QUICK_CANCEL_WINDOW_MS) continue;
    if (alreadyFlagged.has(booking.id)) continue;

    await prisma.fraudFlag.create({
      data: {
        bookingId: booking.id,
        userId: booking.userId,
        reason,
        severity: "LOW",
        metadata: { amount: booking.totalAmount.toNumber(), currency: booking.currency, gapMs },
      },
    });
    created++;
  }
  return created;
}

/** Many accounts referred by the same person signing up in a short window
 * — plausible referral-reward farming (fake/disposable accounts created
 * just to trigger the $10 referral credit on a first completed booking). */
async function scanReferralFarming(): Promise<number> {
  const since = new Date(Date.now() - REFERRAL_FARMING_WINDOW_HOURS * 60 * 60 * 1000);
  const recentReferrals = await prisma.user.findMany({
    where: { referredById: { not: null }, createdAt: { gte: since } },
    select: { referredById: true, createdAt: true },
  });

  const byReferrer = new Map<string, number>();
  for (const row of recentReferrals) {
    if (!row.referredById) continue;
    byReferrer.set(row.referredById, (byReferrer.get(row.referredById) ?? 0) + 1);
  }

  const reason = `${REFERRAL_FARMING_THRESHOLD}+ referred signups within 24 hours`;
  const candidateReferrerIds = Array.from(byReferrer.entries())
    .filter(([, count]) => count >= REFERRAL_FARMING_THRESHOLD)
    .map(([referrerId]) => referrerId);
  const alreadyFlagged = await getAlreadyFlaggedUserIds(reason, candidateReferrerIds);

  let created = 0;
  for (const [referrerId, count] of byReferrer) {
    if (count < REFERRAL_FARMING_THRESHOLD || alreadyFlagged.has(referrerId)) continue;

    await prisma.fraudFlag.create({
      data: { userId: referrerId, reason, severity: "HIGH", metadata: { referredCount: count } },
    });
    created++;
  }
  return created;
}

export async function runFraudScan() {
  const [rapidBookings, quickCancellations, referralFarming] = await Promise.all([
    scanRapidRepeatBookings(),
    scanQuickHighValueCancellations(),
    scanReferralFarming(),
  ]);

  const totalFlagsCreated = rapidBookings + quickCancellations + referralFarming;
  logger.info("admin.fraud_scan.run", { rapidBookings, quickCancellations, referralFarming, totalFlagsCreated });
  return { rapidBookings, quickCancellations, referralFarming, totalFlagsCreated };
}

export async function getFraudFlags(filters: { status?: "OPEN" | "REVIEWED" | "DISMISSED" } = {}) {
  return prisma.fraudFlag.findMany({
    where: { status: filters.status ?? "OPEN" },
    orderBy: [{ severity: "desc" }, { createdAt: "desc" }],
    take: 100,
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      booking: { select: { bookingNumber: true, totalAmount: true, currency: true } },
      reviewedBy: { select: { firstName: true, lastName: true } },
    },
  });
}

export type AdminFraudFlag = Awaited<ReturnType<typeof getFraudFlags>>[number];

export async function updateFraudFlagStatus(
  flagId: string,
  status: "REVIEWED" | "DISMISSED",
  reviewedById: string,
) {
  await prisma.fraudFlag.update({
    where: { id: flagId },
    data: { status, reviewedById, reviewedAt: new Date() },
  });
}
