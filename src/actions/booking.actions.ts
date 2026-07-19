"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { getRoomAvailability, generateBookingNumber, cancelBooking } from "@/services/booking.service";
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

  const entries = await Promise.all(
    roomIds.map(async (roomId) => {
      const { available } = await getRoomAvailability(roomId, inDate, outDate);
      return [roomId, available] as const;
    }),
  );

  return Object.fromEntries(entries);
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

  const totalAmount = room.pricePerNight.toNumber() * nights;

  const booking = await prisma.$transaction(async (tx) => {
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
  });

  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  try {
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email ?? undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: room.currency.toLowerCase(),
            unit_amount: Math.round(totalAmount * 100),
            product_data: {
              name: `${room.property.name} — ${room.name}`,
              description: `${nights} night${nights === 1 ? "" : "s"}, booking ${booking.bookingNumber}`,
            },
          },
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
