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
  confirmBookingPayment,
  assertRoomAvailableTx,
  RoomUnavailableError,
} from "@/services/booking.service";
import { lookupAndValidateCoupon } from "@/services/coupon.service";
import { lookupAndValidateGiftCard, redeemGiftCardTx } from "@/services/gift-card.service";
import { redeemLoyaltyPointsTx } from "@/services/loyalty.service";
import { computeSubtotal, computeBookingPrice } from "@/lib/pricing";
import { checkoutSchema, type CheckoutInput } from "@/features/booking/schemas";
import { recordAuditLog } from "@/lib/audit-log";
import { captureEvent } from "@/lib/analytics/posthog-server";

/** Thrown inside the booking transaction when a loyalty redemption fails
 * its re-validation (see redeemLoyaltyPointsTx) — caught outside the
 * transaction the same way RoomUnavailableError already is, so the whole
 * booking rolls back rather than being created with a rejected redemption. */
class LoyaltyRedemptionFailedError extends Error {}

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
  captureEvent(session.user.id, "checkout_started", { roomId: data.roomId, hasCoupon: Boolean(data.couponCode) });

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
    captureEvent(session.user.id, "coupon_applied", { code: data.couponCode, discountAmount });
  }

  const price = computeBookingPrice(pricePerNight, nights, discountAmount);
  // The booking's recorded value — what cancellation refunds are computed
  // as a percentage of (see cancelBooking). Gift cards and loyalty points
  // are a payment method against this amount, not a change to it — same
  // reasoning as why a coupon discount already lives inside `price`, not
  // stacked separately.
  const totalAmount = price.grandTotal;

  // Same "never trust the client's preview" rule as the coupon above. Both
  // are capped sequentially so they can never combine to exceed the total —
  // gift card first, loyalty points against whatever's left.
  let giftCard: { id: string; code: string; balance: number } | null = null;
  let giftCardApplied = 0;
  if (data.giftCardCode) {
    const giftCardResult = await lookupAndValidateGiftCard(data.giftCardCode, room.currency);
    if (!giftCardResult.success) {
      return { success: false as const, error: giftCardResult.error };
    }
    giftCard = giftCardResult.giftCard;
    giftCardApplied = Math.round(Math.min(giftCard.balance, totalAmount) * 100) / 100;
  }

  const loyaltyPointsRequested = data.loyaltyPointsToRedeem ?? 0;

  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  let booking;
  let amountDue = 0;
  try {
    const result = await prisma.$transaction(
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

        let remaining = totalAmount;
        if (giftCard && giftCardApplied > 0) {
          const applied = await redeemGiftCardTx(tx, giftCard.id, giftCardApplied, { bookingId: created.id });
          remaining = Math.round((remaining - applied) * 100) / 100;
        }

        let loyaltyDiscount = 0;
        if (loyaltyPointsRequested > 0 && remaining > 0) {
          const loyaltyResult = await redeemLoyaltyPointsTx(tx, session.user.id, loyaltyPointsRequested, created.id);
          if (!loyaltyResult.success) {
            throw new LoyaltyRedemptionFailedError(loyaltyResult.error);
          }
          loyaltyDiscount = Math.min(loyaltyResult.dollarValue, remaining);
          remaining = Math.round((remaining - loyaltyDiscount) * 100) / 100;
        }

        const due = Math.max(0, remaining);

        await tx.payment.create({
          data: {
            bookingId: created.id,
            userId: session.user.id,
            amount: due,
            currency: room.currency,
            provider: due > 0 ? "stripe" : "credit",
            status: due > 0 ? "PENDING" : "SUCCESS",
            paidAt: due > 0 ? undefined : new Date(),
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

        return { booking: created, due };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    booking = result.booking;
    amountDue = result.due;
  } catch (error) {
    if (error instanceof RoomUnavailableError || error instanceof LoyaltyRedemptionFailedError) {
      return { success: false as const, error: error.message };
    }
    throw error;
  }

  await recordAuditLog({
    actorId: session.user.id,
    action: "BOOKING_CREATED",
    entityType: "Booking",
    entityId: booking.id,
    newValue: { totalAmount, amountDue, currency: room.currency, roomId: room.id, checkIn: data.checkIn, checkOut: data.checkOut },
  });

  if (amountDue <= 0) {
    // Fully covered by gift card + loyalty credit — nothing for Stripe to
    // charge, and no webhook will ever fire for this booking. Reuses the
    // exact same confirm path a real Stripe payment goes through (status
    // flip PENDING -> CONFIRMED, notification, confirmation email) instead
    // of duplicating that logic here.
    await confirmBookingPayment(booking.id, null);
    return { success: true as const, url: `${origin}/booking/confirmation/${booking.id}`, bookingId: booking.id };
  }

  try {
    // Itemized rather than one lump sum, so Stripe's own hosted checkout
    // page shows the same subtotal/tax/fee/discount breakdown as our
    // checkout page — Stripe doesn't support a negative-amount line item
    // without creating one of its own native Coupon objects (a separate
    // concept from this app's own DB-driven Coupon model), so any discount
    // is folded into these line amounts instead; the description names the
    // coupon/credit explicitly so nothing is hidden.
    const currency = room.currency.toLowerCase();
    const roomLineAmount = Math.max(0, price.subtotal - price.discountAmount);

    // Gift card + loyalty credit reduces what's actually charged beyond the
    // coupon-adjusted price above — applied against the room line first,
    // cascading into tax/fee lines if the credit is larger than the room
    // line alone (e.g. a heavily-discounted room plus a large gift card).
    // roomLineAmount + tax + serviceFee + cleaningFee always equals
    // totalAmount by construction, so this is just totalAmount - amountDue —
    // these four lines are guaranteed to sum to exactly `amountDue`.
    const creditBeyondCoupon = Math.max(0, Math.round((totalAmount - amountDue) * 100) / 100);
    let remainingCredit = creditBeyondCoupon;
    function applyCredit(amount: number): number {
      const taken = Math.min(amount, remainingCredit);
      remainingCredit = Math.round((remainingCredit - taken) * 100) / 100;
      return Math.round((amount - taken) * 100) / 100;
    }
    const finalRoomLine = applyCredit(roomLineAmount);
    const finalTax = applyCredit(price.taxAmount);
    const finalServiceFee = applyCredit(price.serviceFee);
    const finalCleaningFee = applyCredit(price.cleaningFee);

    const creditNote = creditBeyondCoupon > 0 ? ` — gift card/loyalty credit applied (-${creditBeyondCoupon.toFixed(2)})` : "";
    const roomDescription =
      (price.discountAmount > 0
        ? `${nights} night${nights === 1 ? "" : "s"}, booking ${booking.bookingNumber} — coupon ${data.couponCode} applied (-${price.discountAmount.toFixed(2)})`
        : `${nights} night${nights === 1 ? "" : "s"}, booking ${booking.bookingNumber}`) + creditNote;

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email ?? undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: Math.round(finalRoomLine * 100),
            product_data: { name: `${room.property.name} — ${room.name}`, description: roomDescription },
          },
        },
        {
          quantity: 1,
          price_data: { currency, unit_amount: Math.round(finalTax * 100), product_data: { name: "Taxes" } },
        },
        {
          quantity: 1,
          price_data: { currency, unit_amount: Math.round(finalServiceFee * 100), product_data: { name: "Service fee" } },
        },
        {
          quantity: 1,
          price_data: { currency, unit_amount: Math.round(finalCleaningFee * 100), product_data: { name: "Cleaning fee" } },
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
    captureEvent(session.user.id, "payment_failed", { bookingId: booking.id, stage: "checkout_session_create", message });
    return { success: false as const, error: message, bookingId: booking.id };
  }
}
