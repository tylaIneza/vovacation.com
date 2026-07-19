import { prisma } from "@/lib/prisma";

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

export async function getRoomAvailability(
  roomId: string,
  checkIn: Date,
  checkOut: Date,
  requestedRooms = 1,
) {
  const room = await prisma.room.findUniqueOrThrow({ where: { id: roomId } });

  const overlappingCount = await prisma.booking.count({
    where: {
      roomId,
      status: { in: ["PENDING", "CONFIRMED"] },
      checkInDate: { lt: checkOut },
      checkOutDate: { gt: checkIn },
    },
  });

  return computeAvailability(room.quantity, overlappingCount, requestedRooms);
}

/**
 * Marks a booking's payment as successful. Idempotent — safe to call from
 * both the Stripe webhook and the confirmation page's fallback reconciliation
 * (normal in local dev, where `stripe listen` usually isn't running).
 */
export async function confirmBookingPayment(bookingId: string, transactionId: string | null) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { user: { select: { email: true } }, property: { select: { name: true } } },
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

  // TODO: wire a transactional email provider; logged for local development.
  console.info(
    `[booking-confirmation] ${booking.user.email}: ${booking.bookingNumber} at ${booking.property.name} confirmed`,
  );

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
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.userId !== userId) {
    return { success: false as const, error: "Booking not found" };
  }
  if (booking.status === "CANCELLED" || booking.status === "COMPLETED") {
    return { success: false as const, error: "This booking can no longer be cancelled" };
  }

  await prisma.$transaction([
    prisma.booking.update({ where: { id: bookingId }, data: { status: "CANCELLED" } }),
    prisma.payment.updateMany({ where: { bookingId }, data: { status: "REFUNDED" } }),
  ]);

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
