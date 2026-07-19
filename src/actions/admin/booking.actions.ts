"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { requirePermission } from "@/lib/authorization";
import { recordAuditLog } from "@/lib/audit-log";
import type { BookingStatus } from "@prisma/client";

export async function updateBookingStatusAdmin(bookingId: string, status: BookingStatus) {
  const session = await requirePermission("MANAGE_BOOKINGS");
  const booking = await prisma.booking.update({ where: { id: bookingId }, data: { status } });

  await recordAuditLog({
    actorId: session.user.id,
    action: `BOOKING_STATUS_${status}`,
    entityType: "Booking",
    entityId: bookingId,
    description: `Set booking ${booking.bookingNumber} status to ${status}`,
  });

  revalidatePath("/admin/bookings");
  return { success: true as const };
}

export async function refundBookingAdmin(bookingId: string) {
  const session = await requirePermission("MANAGE_REFUNDS");

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payment: true },
  });
  if (!booking) return { success: false as const, error: "Booking not found" };
  if (!booking.payment || booking.payment.status !== "SUCCESS") {
    return { success: false as const, error: "This booking has no successful payment to refund" };
  }

  try {
    if (booking.payment.transactionId) {
      await stripe.refunds.create({ payment_intent: booking.payment.transactionId });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Refund failed";
    return { success: false as const, error: message };
  }

  await prisma.$transaction([
    prisma.payment.update({ where: { bookingId }, data: { status: "REFUNDED" } }),
    prisma.booking.update({ where: { id: bookingId }, data: { status: "REFUNDED" } }),
    prisma.notification.create({
      data: {
        userId: booking.userId,
        title: "Booking refunded",
        message: `Your booking ${booking.bookingNumber} has been refunded.`,
      },
    }),
  ]);

  await recordAuditLog({
    actorId: session.user.id,
    action: "REFUND_BOOKING",
    entityType: "Booking",
    entityId: bookingId,
    description: `Refunded booking ${booking.bookingNumber} (${booking.currency} ${booking.totalAmount.toString()})`,
  });

  revalidatePath("/admin/bookings");
  return { success: true as const };
}
