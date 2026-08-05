import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { Prisma } from "@prisma/client";
import { EmailService } from "@/lib/email/email-service";
import { logger } from "@/lib/logger";

export async function getRoomForCheckout(roomId: string) {
  try {
    return await prisma.room.findUnique({
      where: { id: roomId, deletedAt: null },
      include: {
        images: { orderBy: { order: "asc" }, take: 1 },
        property: {
          select: {
            id: true,
            name: true,
            slug: true,
            city: { select: { name: true } },
            country: { select: { name: true } },
            images: { orderBy: { order: "asc" }, take: 1 },
          },
        },
      },
    });
  } catch {
    return null;
  }
}

export async function getBookingForConfirmation(bookingId: string) {
  try {
    return await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: { select: { name: true, slug: true, city: true, country: true } },
        room: { select: { name: true } },
        payment: true,
      },
    });
  } catch {
    return null;
  }
}

/**
 * Pure availability math — no I/O — so double-booking prevention is
 * unit-testable without a database.
 */
export function computeAvailability(
  quantity: number,
  overlappingCount: number,
  requestedRooms = 1,
) {
  const remaining = Math.max(0, quantity - overlappingCount);
  return { available: remaining >= requestedRooms, remaining };
}

/**
 * A PENDING booking is created (holding inventory) before the Stripe
 * Checkout redirect even happens, so an abandoned/never-completed checkout
 * would otherwise hold a room hostage forever — nothing ever expires it back
 * to available. Only count a PENDING booking against inventory while it's
 * still plausibly an in-progress checkout; older PENDING rows are treated as
 * abandoned and ignored here (they still get cleaned up to CANCELLED
 * out-of-band, but must not block other guests in the meantime).
 */
const PENDING_HOLD_MINUTES = 30;

function activeOverlapWhere(roomId: string, checkIn: Date, checkOut: Date): Prisma.BookingWhereInput {
  return {
    roomId,
    checkInDate: { lt: checkOut },
    checkOutDate: { gt: checkIn },
    OR: [
      { status: "CONFIRMED" },
      { status: "PENDING", createdAt: { gte: new Date(Date.now() - PENDING_HOLD_MINUTES * 60_000) } },
    ],
  };
}

export async function getRoomAvailability(
  roomId: string,
  checkIn: Date,
  checkOut: Date,
  requestedRooms = 1,
) {
  const room = await prisma.room.findUniqueOrThrow({ where: { id: roomId } });
  const overlappingCount = await prisma.booking.count({ where: activeOverlapWhere(roomId, checkIn, checkOut) });
  return computeAvailability(room.quantity, overlappingCount, requestedRooms);
}

/**
 * Batched form of getRoomAvailability for checking many rooms at once (the
 * room selector re-checks every room on a property whenever the date range
 * changes) — 2 queries total instead of 2 per room. Rooms with zero
 * overlapping bookings never appear in the groupBy result at all, so a
 * missing entry means 0, not "unknown".
 */
export async function getRoomsAvailability(
  roomIds: string[],
  checkIn: Date,
  checkOut: Date,
  requestedRooms = 1,
): Promise<Map<string, boolean>> {
  if (roomIds.length === 0) return new Map();

  const [rooms, overlapping] = await Promise.all([
    prisma.room.findMany({ where: { id: { in: roomIds } }, select: { id: true, quantity: true } }),
    prisma.booking.groupBy({
      by: ["roomId"],
      where: {
        roomId: { in: roomIds },
        checkInDate: { lt: checkOut },
        checkOutDate: { gt: checkIn },
        OR: [
          { status: "CONFIRMED" },
          { status: "PENDING", createdAt: { gte: new Date(Date.now() - PENDING_HOLD_MINUTES * 60_000) } },
        ],
      },
      _count: { _all: true },
    }),
  ]);

  const overlapByRoom = new Map(overlapping.map((row) => [row.roomId, row._count._all]));
  return new Map(
    rooms.map((room) => [
      room.id,
      computeAvailability(room.quantity, overlapByRoom.get(room.id) ?? 0, requestedRooms).available,
    ]),
  );
}

export class RoomUnavailableError extends Error {
  constructor() {
    super("This room is fully booked for the selected dates");
    this.name = "RoomUnavailableError";
  }
}

/**
 * Authoritative availability re-check, run *inside* the same serializable
 * transaction that creates the booking. The action's earlier
 * getRoomAvailability() call is only a fast pre-check for UX — between that
 * check and the transaction commit, another request can race in and create
 * a competing booking. Serializable isolation makes MySQL detect that
 * conflict and abort one of the two transactions rather than silently
 * overbooking the room. Throws RoomUnavailableError if no room is left.
 */
export async function assertRoomAvailableTx(
  tx: Prisma.TransactionClient,
  roomId: string,
  checkIn: Date,
  checkOut: Date,
  quantity: number,
  requestedRooms = 1,
) {
  const overlappingCount = await tx.booking.count({ where: activeOverlapWhere(roomId, checkIn, checkOut) });
  if (!computeAvailability(quantity, overlappingCount, requestedRooms).available) {
    throw new RoomUnavailableError();
  }
}

/**
 * Marks a booking's payment as successful. Idempotent — safe to call from
 * both the Stripe webhook and the confirmation page's fallback reconciliation
 * (normal in local dev, where `stripe listen` usually isn't running).
 */
export async function confirmBookingPayment(bookingId: string, transactionId: string | null) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      user: { select: { firstName: true, email: true } },
      property: { select: { name: true } },
      room: { select: { name: true } },
    },
  });
  if (!booking || booking.status === "CONFIRMED") return booking;

  const [, updated] = await prisma.$transaction([
    prisma.payment.update({
      where: { bookingId },
      data: { status: "SUCCESS", transactionId: transactionId ?? undefined, paidAt: new Date() },
    }),
    prisma.booking.update({ where: { id: bookingId }, data: { status: "CONFIRMED" } }),
    prisma.notification.create({
      data: {
        userId: booking.userId,
        title: "Booking confirmed",
        message: `Your stay at ${booking.property.name} (${booking.bookingNumber}) is confirmed.`,
      },
    }),
  ]);

  logger.info("booking.confirmed", { bookingId, bookingNumber: booking.bookingNumber, amount: booking.totalAmount.toNumber(), currency: booking.currency });

  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  await EmailService.sendBookingConfirmation(booking.user.email, {
    guestName: booking.user.firstName,
    propertyName: booking.property.name,
    roomName: booking.room.name,
    bookingNumber: booking.bookingNumber,
    checkInDate: booking.checkInDate,
    checkOutDate: booking.checkOutDate,
    totalAmount: booking.totalAmount.toNumber(),
    currency: booking.currency,
    confirmationUrl: `${origin}/booking/confirmation/${booking.id}`,
  });

  return updated;
}

export async function getUserBookings(userId: string) {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId },
      orderBy: { checkInDate: "desc" },
      include: {
        property: {
          select: {
            name: true,
            slug: true,
            city: { select: { name: true } },
            country: { select: { name: true } },
            images: { orderBy: { order: "asc" }, take: 1 },
          },
        },
        room: { select: { name: true } },
        payment: { select: { status: true } },
        review: { select: { id: true } },
      },
    });

    const now = new Date();
    const upcoming = bookings.filter(
      (b) => b.status !== "CANCELLED" && b.checkOutDate >= now,
    );
    const past = bookings.filter(
      (b) => b.status !== "CANCELLED" && b.checkOutDate < now,
    );
    const cancelled = bookings.filter((b) => b.status === "CANCELLED");

    return { upcoming, past, cancelled };
  } catch {
    return { upcoming: [], past: [], cancelled: [] };
  }
}

export type UserBooking = Awaited<ReturnType<typeof getUserBookings>>["upcoming"][number];

export async function cancelBooking(bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payment: true, property: { select: { name: true } }, user: { select: { firstName: true, email: true } } },
  });
  if (!booking || booking.userId !== userId) {
    return { success: false as const, error: "Booking not found" };
  }
  if (booking.status === "CANCELLED" || booking.status === "COMPLETED") {
    return { success: false as const, error: "This booking can no longer be cancelled" };
  }

  // Only a booking that was actually charged has money to return — refund it
  // through Stripe first so the payment row is never marked REFUNDED without
  // the guest actually receiving their money back. A booking whose payment
  // never completed (still PENDING) just gets cancelled outright.
  const wasPaid = booking.payment?.status === "SUCCESS";
  if (wasPaid && booking.payment?.transactionId) {
    try {
      await stripe.refunds.create({ payment_intent: booking.payment.transactionId });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Refund failed";
      logger.error("refund.failed", { bookingId, bookingNumber: booking.bookingNumber, error: message });
      return { success: false as const, error: `Cancellation failed: ${message}. Please contact support.` };
    }
  }

  await prisma.$transaction([
    prisma.booking.update({ where: { id: bookingId }, data: { status: "CANCELLED" } }),
    ...(wasPaid
      ? [prisma.payment.updateMany({ where: { bookingId }, data: { status: "REFUNDED" as const } })]
      : []),
  ]);

  logger.info(wasPaid ? "refund.issued" : "booking.cancelled", {
    bookingId,
    bookingNumber: booking.bookingNumber,
    amount: booking.totalAmount.toNumber(),
    currency: booking.currency,
  });

  await EmailService.sendBookingCancellation(booking.user.email, {
    guestName: booking.user.firstName,
    propertyName: booking.property.name,
    bookingNumber: booking.bookingNumber,
    refunded: wasPaid,
    amount: booking.totalAmount.toNumber(),
    currency: booking.currency,
  });

  return { success: true as const };
}

const BOOKING_NUMBER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateBookingNumber(now = new Date()) {
  const datePart = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");

  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += BOOKING_NUMBER_ALPHABET[Math.floor(Math.random() * BOOKING_NUMBER_ALPHABET.length)];
  }

  return `VOV-${datePart}-${suffix}`;
}
