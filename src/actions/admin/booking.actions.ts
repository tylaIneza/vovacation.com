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

  let stripeRefundId: string | undefined;
  try {
    if (booking.payment.transactionId) {
      const stripeRefund = await stripe.refunds.create({ payment_intent: booking.payment.transactionId });
      stripeRefundId = stripeRefund.id;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Refund failed";
    return { success: false as const, error: message };
  }

  // Same Refund row every guest self-cancellation creates (see
  // cancelBooking) — an admin-issued manual refund is still a refund, and
  // the admin refund dashboard reads from this one table, not from
  // Payment.status alone, so it has to land here too or it would silently
  // be missing from that view.
  await prisma.$transaction([
    prisma.payment.update({ where: { bookingId }, data: { status: "REFUNDED" } }),
    prisma.booking.update({ where: { id: bookingId }, data: { status: "REFUNDED" } }),
    prisma.refund.create({
      data: {
        paymentId: booking.payment.id,
        amount: booking.payment.amount,
        reason: "Manually refunded by admin",
        stripeRefundId,
        status: "PROCESSED",
        processedById: session.user.id,
      },
    }),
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
