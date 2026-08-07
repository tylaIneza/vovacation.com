import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { Prisma } from "@prisma/client";
import { EmailService } from "@/lib/email/email-service";
import { logger } from "@/lib/logger";
import { cached, CACHE_KEYS, CACHE_TTL_SECONDS } from "@/lib/cache";

export async function getActiveExperiences() {
  return cached(CACHE_KEYS.activeExperiences, CACHE_TTL_SECONDS.medium, getActiveExperiencesUncached);
}

async function getActiveExperiencesUncached() {
  try {
    return await prisma.experience.findMany({
      where: { deletedAt: null, active: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      include: { city: { include: { country: true } } },
    });
  } catch {
    return [];
  }
}

export type PublicExperience = Awaited<ReturnType<typeof getActiveExperiences>>[number];

export async function getExperienceBySlug(slug: string) {
  try {
    return await prisma.experience.findFirst({
      where: { slug, deletedAt: null, active: true },
      include: {
        city: { include: { country: true } },
        images: { orderBy: { order: "asc" } },
        availability: {
          where: { isBlocked: false, date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
          orderBy: [{ date: "asc" }, { timeSlot: "asc" }],
        },
      },
    });
  } catch {
    return null;
  }
}

export type ExperienceDetail = NonNullable<Awaited<ReturnType<typeof getExperienceBySlug>>>;

export async function getExperienceForCheckout(experienceId: string) {
  try {
    return await prisma.experience.findUnique({
      where: { id: experienceId, deletedAt: null },
      include: { images: { orderBy: { order: "asc" }, take: 1 } },
    });
  } catch {
    return null;
  }
}

export async function getExperienceAvailabilitySlot(availabilityId: string) {
  try {
    return await prisma.experienceAvailability.findUnique({ where: { id: availabilityId } });
  } catch {
    return null;
  }
}

/**
 * Pure availability math — no I/O — mirrors computeAvailability in
 * booking.service.ts so double-booking prevention is unit-testable.
 */
export function computeExperienceAvailability(
  maxParticipants: number,
  bookedParticipants: number,
  requestedParticipants = 1,
) {
  const remaining = Math.max(0, maxParticipants - bookedParticipants);
  return { available: remaining >= requestedParticipants, remaining };
}

// Mirrors PENDING_HOLD_MINUTES in booking.service.ts: a PENDING experience
// booking holds a spot before the Stripe redirect even happens, so an
// abandoned checkout must not block that spot forever.
const PENDING_HOLD_MINUTES = 30;

function activeExperienceOverlapWhere(availabilityId: string): Prisma.ExperienceBookingWhereInput {
  return {
    availabilityId,
    OR: [
      { status: "CONFIRMED" },
      { status: "PENDING", createdAt: { gte: new Date(Date.now() - PENDING_HOLD_MINUTES * 60_000) } },
    ],
  };
}

export async function getExperienceAvailability(availabilityId: string, requestedParticipants = 1) {
  const slot = await prisma.experienceAvailability.findUniqueOrThrow({ where: { id: availabilityId } });

  const bookedAggregate = await prisma.experienceBooking.aggregate({
    where: activeExperienceOverlapWhere(availabilityId),
    _sum: { participants: true },
  });

  return computeExperienceAvailability(
    slot.maxParticipants,
    bookedAggregate._sum.participants ?? 0,
    requestedParticipants,
  );
}

export class ExperienceSlotUnavailableError extends Error {
  constructor() {
    super("Not enough spots left for this slot");
    this.name = "ExperienceSlotUnavailableError";
  }
}

/** Authoritative re-check inside the booking transaction — see assertRoomAvailableTx in booking.service.ts for why. */
export async function assertExperienceSlotAvailableTx(
  tx: Prisma.TransactionClient,
  availabilityId: string,
  maxParticipants: number,
  requestedParticipants: number,
) {
  const bookedAggregate = await tx.experienceBooking.aggregate({
    where: activeExperienceOverlapWhere(availabilityId),
    _sum: { participants: true },
  });
  if (
    !computeExperienceAvailability(maxParticipants, bookedAggregate._sum.participants ?? 0, requestedParticipants)
      .available
  ) {
    throw new ExperienceSlotUnavailableError();
  }
}

/**
 * Marks an experience booking's payment as successful. Idempotent — safe to
 * call from both the Stripe webhook and the confirmation page's fallback
 * reconciliation (normal in local dev, where `stripe listen` usually isn't
 * running).
 */
export async function confirmExperienceBookingPayment(bookingId: string, transactionId: string | null) {
  const booking = await prisma.experienceBooking.findUnique({
    where: { id: bookingId },
    include: { user: { select: { firstName: true, email: true } }, experience: { select: { title: true } } },
  });
  if (!booking || booking.status === "CONFIRMED") return booking;

  const [, updated] = await prisma.$transaction([
    prisma.experiencePayment.update({
      where: { experienceBookingId: bookingId },
      data: { status: "SUCCESS", transactionId: transactionId ?? undefined, paidAt: new Date() },
    }),
    prisma.experienceBooking.update({ where: { id: bookingId }, data: { status: "CONFIRMED" } }),
    prisma.notification.create({
      data: {
        userId: booking.userId,
        title: "Experience booking confirmed",
        message: `Your booking for ${booking.experience.title} (${booking.bookingNumber}) is confirmed.`,
      },
    }),
  ]);

  logger.info("booking.confirmed", {
    bookingId,
    bookingNumber: booking.bookingNumber,
    kind: "experience",
    amount: booking.totalAmount.toNumber(),
    currency: booking.currency,
  });

  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  await EmailService.sendBookingConfirmation(booking.user.email, {
    guestName: booking.user.firstName,
    propertyName: booking.experience.title,
    roomName: `${booking.timeSlot} · ${booking.participants} participant${booking.participants === 1 ? "" : "s"}`,
    bookingNumber: booking.bookingNumber,
    checkInDate: booking.date,
    checkOutDate: booking.date,
    totalAmount: booking.totalAmount.toNumber(),
    currency: booking.currency,
    confirmationUrl: `${origin}/experiences/confirmation/${booking.id}`,
  });

  return updated;
}

export async function getUserExperienceBookings(userId: string) {
  try {
    const bookings = await prisma.experienceBooking.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      include: {
        experience: {
          select: { title: true, slug: true, image: true, city: { select: { name: true, country: true } } },
        },
        payment: { select: { status: true } },
      },
    });

    const now = new Date();
    const upcoming = bookings.filter((b) => b.status !== "CANCELLED" && b.date >= now);
    const past = bookings.filter((b) => b.status !== "CANCELLED" && b.date < now);
    const cancelled = bookings.filter((b) => b.status === "CANCELLED");

    return { upcoming, past, cancelled };
  } catch {
    return { upcoming: [], past: [], cancelled: [] };
  }
}

export type UserExperienceBooking = Awaited<ReturnType<typeof getUserExperienceBookings>>["upcoming"][number];

export async function cancelExperienceBooking(bookingId: string, userId: string) {
  const booking = await prisma.experienceBooking.findUnique({
    where: { id: bookingId },
    include: { payment: true, experience: { select: { title: true } }, user: { select: { firstName: true, email: true } } },
  });
  if (!booking || booking.userId !== userId) {
    return { success: false as const, error: "Booking not found" };
  }
  if (booking.status === "CANCELLED" || booking.status === "COMPLETED") {
    return { success: false as const, error: "This booking can no longer be cancelled" };
  }

  // See cancelBooking() in booking.service.ts: never mark a payment REFUNDED
  // without actually refunding it through Stripe first.
  const wasPaid = booking.payment?.status === "SUCCESS";
  let stripeRefundId: string | undefined;
  if (wasPaid && booking.payment?.transactionId) {
    try {
      const stripeRefund = await stripe.refunds.create({ payment_intent: booking.payment.transactionId });
      stripeRefundId = stripeRefund.id;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Refund failed";
      logger.error("refund.failed", { bookingId, bookingNumber: booking.bookingNumber, kind: "experience", error: message });
      return { success: false as const, error: `Cancellation failed: ${message}. Please contact support.` };
    }
  }

  await prisma.$transaction([
    prisma.experienceBooking.update({ where: { id: bookingId }, data: { status: "CANCELLED" } }),
    ...(wasPaid
      ? [
          prisma.experiencePayment.updateMany({
            where: { experienceBookingId: bookingId },
            data: { status: "REFUNDED" as const },
          }),
          prisma.refund.create({
            data: {
              experiencePaymentId: booking.payment!.id,
              amount: booking.payment!.amount,
              reason: "Guest cancellation — experiences are always fully refunded",
              stripeRefundId,
              status: "PROCESSED",
            },
          }),
        ]
      : []),
  ]);

  logger.info(wasPaid ? "refund.issued" : "booking.cancelled", {
    bookingId,
    bookingNumber: booking.bookingNumber,
    kind: "experience",
    amount: booking.totalAmount.toNumber(),
    currency: booking.currency,
  });

  await EmailService.sendBookingCancellation(booking.user.email, {
    guestName: booking.user.firstName,
    propertyName: booking.experience.title,
    bookingNumber: booking.bookingNumber,
    hadPayment: wasPaid,
    refundAmount: wasPaid ? booking.totalAmount.toNumber() : 0,
    refundPercent: 100,
    currency: booking.currency,
  });

  return { success: true as const };
}

const BOOKING_NUMBER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateExperienceBookingNumber(now = new Date()) {
  const datePart = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");

  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += BOOKING_NUMBER_ALPHABET[Math.floor(Math.random() * BOOKING_NUMBER_ALPHABET.length)];
  }

  return `VOX-${datePart}-${suffix}`;
}
