"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import {
  getExperienceAvailability,
  generateExperienceBookingNumber,
  cancelExperienceBooking,
  assertExperienceSlotAvailableTx,
  ExperienceSlotUnavailableError,
} from "@/services/experience.service";
import { experienceCheckoutSchema, type ExperienceCheckoutInput } from "@/features/experiences/schemas";

export async function cancelExperienceBookingAction(bookingId: string) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const result = await cancelExperienceBooking(bookingId, session.user.id);
  if (result.success) revalidatePath("/dashboard/experiences");
  return result;
}

export async function createExperienceBooking(input: ExperienceCheckoutInput) {
  const session = await auth();
  if (!session?.user) {
    return { success: false as const, error: "Sign in to complete your booking" };
  }

  const account = await prisma.user.findUnique({ where: { id: session.user.id }, select: { emailVerified: true } });
  if (!account?.emailVerified) {
    return { success: false as const, error: "Please verify your email before booking. Check your inbox for the verification link." };
  }

  const parsed = experienceCheckoutSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const data = parsed.data;

  const slot = await prisma.experienceAvailability.findUnique({
    where: { id: data.availabilityId },
    include: {
      experience: {
        select: { id: true, title: true, slug: true, pricePerPerson: true, currency: true, deletedAt: true, active: true },
      },
    },
  });
  if (!slot || slot.experienceId !== data.experienceId || slot.isBlocked || !slot.experience.active || slot.experience.deletedAt) {
    return { success: false as const, error: "This slot is no longer available" };
  }

  const availability = await getExperienceAvailability(data.availabilityId, data.participants);
  if (!availability.available) {
    return { success: false as const, error: "Not enough spots left for this slot" };
  }

  const totalAmount = slot.experience.pricePerPerson.toNumber() * data.participants;

  let booking;
  try {
    booking = await prisma.$transaction(
      async (tx) => {
        // Authoritative re-check under Serializable isolation — see
        // createBooking() in booking.actions.ts for why the earlier
        // getExperienceAvailability() call above isn't sufficient on its own.
        await assertExperienceSlotAvailableTx(tx, slot.id, slot.maxParticipants, data.participants);

        const created = await tx.experienceBooking.create({
          data: {
            bookingNumber: generateExperienceBookingNumber(),
            userId: session.user.id,
            experienceId: slot.experience.id,
            availabilityId: slot.id,
            date: slot.date,
            timeSlot: slot.timeSlot,
            participants: data.participants,
            totalAmount,
            currency: slot.experience.currency,
            status: "PENDING",
          },
        });

        await tx.experiencePayment.create({
          data: {
            experienceBookingId: created.id,
            userId: session.user.id,
            amount: totalAmount,
            currency: slot.experience.currency,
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
    if (error instanceof ExperienceSlotUnavailableError) {
      return { success: false as const, error: error.message };
    }
    throw error;
  }

  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  try {
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email ?? undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: slot.experience.currency.toLowerCase(),
            unit_amount: Math.round(totalAmount * 100),
            product_data: {
              name: slot.experience.title,
              description: `${data.participants} participant${data.participants === 1 ? "" : "s"}, ${slot.timeSlot} on ${slot.date.toISOString().slice(0, 10)}, booking ${booking.bookingNumber}`,
            },
          },
        },
      ],
      metadata: { bookingType: "experience", experienceBookingId: booking.id },
      success_url: `${origin}/experiences/confirmation/${booking.id}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/experiences/${slot.experience.slug}`,
    });

    await prisma.experiencePayment.update({
      where: { experienceBookingId: booking.id },
      data: { transactionId: checkoutSession.id },
    });

    return { success: true as const, url: checkoutSession.url, bookingId: booking.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Payment setup failed";
    return { success: false as const, error: message, bookingId: booking.id };
  }
}
