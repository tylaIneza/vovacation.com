"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import {
  getRoomAvailability,
  getRoomsAvailability,
  generateBookingNumber,
  cancelBooking,
  assertRoomAvailableTx,
  RoomUnavailableError,
} from "@/services/booking.service";
import { lookupAndValidateCoupon } from "@/services/coupon.service";
import { computeSubtotal, computeBookingPrice } from "@/lib/pricing";
import { checkoutSchema, type CheckoutInput } from "@/features/booking/schemas";

export async function cancelBookingAction(bookingId: string) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const result = await cancelBooking(bookingId, session.user.id);
  if (result.success) revalidatePath("/dashboard/bookings");
  return result;
}

export async function checkRoomsAvailability(roomIds: string[], checkIn: string, checkOut: string) {
  const inDate = new Date(checkIn);
  const outDate = new Date(checkOut);
  if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime()) || outDate <= inDate) {
    return {};
  }

  // 2 queries total (see getRoomsAvailability) instead of 2 per room — this
  // re-runs on every date-range change in the room selector.
  const availability = await getRoomsAvailability(roomIds, inDate, outDate);
  return Object.fromEntries(availability);
}

export async function createBooking(input: CheckoutInput) {
  const session = await auth();
  if (!session?.user) {
    return { success: false as const, error: "Sign in to complete your booking" };
  }

  const account = await prisma.user.findUnique({ where: { id: session.user.id }, select: { emailVerified: true } });
  if (!account?.emailVerified) {
    return { success: false as const, error: "Please verify your email before booking. Check your inbox for the verification link." };
  }

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const data = parsed.data;

  const room = await prisma.room.findUnique({
    where: { id: data.roomId },
    include: { property: { select: { id: true, name: true, slug: true } } },
  });
  if (!room || room.status !== "AVAILABLE" || room.deletedAt) {
    return { success: false as const, error: "This room is no longer available" };
  }

  const checkIn = new Date(data.checkIn);
  const checkOut = new Date(data.checkOut);
  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / 86_400_000);

  const availability = await getRoomAvailability(room.id, checkIn, checkOut);
  if (!availability.available) {
    return { success: false as const, error: "This room is fully booked for the selected dates" };
  }

  const pricePerNight = room.pricePerNight.toNumber();

  // Re-validate the coupon here even though the client already previewed it
  // via applyCouponCode() — a previewed discount is never trusted for the
  // actual charge (the coupon could have expired, been deactivated, or hit
  // its minimum spend differently by the time checkout completes).
  let discountAmount = 0;
  if (data.couponCode) {
    const subtotal = computeSubtotal(pricePerNight, nights);
    const couponResult = await lookupAndValidateCoupon(data.couponCode, subtotal);
    if (!couponResult.success) {
      return { success: false as const, error: couponResult.error };
    }
    discountAmount = couponResult.discountAmount;
  }

  const price = computeBookingPrice(pricePerNight, nights, discountAmount);
  const totalAmount = price.grandTotal;

  let booking;
  try {
    booking = await prisma.$transaction(
      async (tx) => {
        // Re-check availability inside the transaction, not just before it —
        // the earlier getRoomAvailability() call above is only a fast UX
        // pre-check. Under Serializable isolation, if a concurrent request
        // is racing to book the same last room, MySQL detects the conflict
        // here (or on commit) instead of letting both succeed.
        await assertRoomAvailableTx(tx, room.id, checkIn, checkOut, room.quantity);

        const created = await tx.booking.create({
          data: {
            bookingNumber: generateBookingNumber(),
            userId: session.user.id,
            propertyId: room.property.id,
            roomId: room.id,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adults: data.adults,
            children: data.children,
            totalAmount,
            currency: room.currency,
            status: "PENDING",
          },
        });

        await tx.payment.create({
          data: {
            bookingId: created.id,
            userId: session.user.id,
            amount: totalAmount,
            currency: room.currency,
            provider: "stripe",
            status: "PENDING",
          },
        });

        await tx.user.update({
          where: { id: session.user.id },
          data: { phone: data.phone },
        });

        await tx.userProfile.upsert({
          where: { userId: session.user.id },
          update: { nationality: data.nationality },
          create: { userId: session.user.id, nationality: data.nationality },
        });

        return created;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (error instanceof RoomUnavailableError) {
      return { success: false as const, error: error.message };
    }
    throw error;
  }

  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  try {
    // Itemized rather than one lump sum, so Stripe's own hosted checkout
    // page shows the same subtotal/tax/fee/discount breakdown as our
    // checkout page — Stripe doesn't support a negative-amount line item
    // without creating one of its own native Coupon objects (a separate
    // concept from this app's own DB-driven Coupon model), so any discount
    // is folded into the room line's amount instead; the description names
    // the coupon and discount explicitly so nothing is hidden. These four
    // lines always sum to exactly `totalAmount` — no rounding drift.
    const currency = room.currency.toLowerCase();
    const roomLineAmount = Math.max(0, price.subtotal - price.discountAmount);
    const roomDescription =
      price.discountAmount > 0
        ? `${nights} night${nights === 1 ? "" : "s"}, booking ${booking.bookingNumber} — coupon ${data.couponCode} applied (-${price.discountAmount.toFixed(2)})`
        : `${nights} night${nights === 1 ? "" : "s"}, booking ${booking.bookingNumber}`;

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email ?? undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: Math.round(roomLineAmount * 100),
            product_data: { name: `${room.property.name} — ${room.name}`, description: roomDescription },
          },
        },
        {
          quantity: 1,
          price_data: { currency, unit_amount: Math.round(price.taxAmount * 100), product_data: { name: "Taxes" } },
        },
        {
          quantity: 1,
          price_data: { currency, unit_amount: Math.round(price.serviceFee * 100), product_data: { name: "Service fee" } },
        },
        {
          quantity: 1,
          price_data: { currency, unit_amount: Math.round(price.cleaningFee * 100), product_data: { name: "Cleaning fee" } },
        },
      ],
      metadata: { bookingId: booking.id },
      success_url: `${origin}/booking/confirmation/${booking.id}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout?roomId=${room.id}&checkIn=${data.checkIn}&checkOut=${data.checkOut}&adults=${data.adults}&children=${data.children}`,
    });

    await prisma.payment.update({
      where: { bookingId: booking.id },
      data: { transactionId: checkoutSession.id },
    });

    return { success: true as const, url: checkoutSession.url, bookingId: booking.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Payment setup failed";
    return { success: false as const, error: message, bookingId: booking.id };
  }
}
