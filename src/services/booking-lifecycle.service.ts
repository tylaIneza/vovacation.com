import { addDays, startOfDay } from "date-fns";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { earnLoyaltyPointsTx } from "@/services/loyalty.service";
import { grantReferralRewardIfEligibleTx } from "@/services/referral.service";
import { EmailService } from "@/lib/email/email-service";

const REMINDER_DAYS_BEFORE_CHECKIN = 1;
const REVIEW_REMINDER_DAYS_AFTER_CHECKOUT = 3;

function calendarDayRange(daysFromNow: number, now: Date): { start: Date; end: Date } {
  const start = startOfDay(addDays(now, daysFromNow));
  return { start, end: addDays(start, 1) };
}

/**
 * Transitions CONFIRMED bookings whose checkout/experience date has passed
 * into COMPLETED — nothing in the codebase ever did this before (confirmed
 * by grep: BookingStatus.COMPLETED was declared but never assigned
 * anywhere), so loyalty points and referral rewards, which only make sense
 * once a stay has actually happened, had no correct trigger point to hook
 * into. This is that trigger point — called by the scheduled route in
 * app/api/cron/booking-lifecycle/route.ts (see that file for why this needs
 * external scheduling: this app has no persistent job runner).
 *
 * Stay bookings (not experience bookings) are what can grant a referral
 * reward — "first completed booking" is scoped to a stay, a deliberate
 * simplification documented here rather than left implicit.
 */
export async function completePastBookings(now: Date = new Date()) {
  const [dueStays, dueExperiences] = await Promise.all([
    prisma.booking.findMany({
      where: { status: "CONFIRMED", checkOutDate: { lt: now } },
      select: { id: true, userId: true, totalAmount: true },
    }),
    prisma.experienceBooking.findMany({
      where: { status: "CONFIRMED", date: { lt: now } },
      select: { id: true, userId: true, totalAmount: true },
    }),
  ]);

  let staysCompleted = 0;
  let experiencesCompleted = 0;

  for (const stay of dueStays) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.booking.update({ where: { id: stay.id }, data: { status: "COMPLETED" } });
        await earnLoyaltyPointsTx(tx, stay.userId, stay.totalAmount.toNumber(), "Stay completed", stay.id);
        await grantReferralRewardIfEligibleTx(tx, stay.id, stay.userId);
      });
      staysCompleted++;
    } catch (error) {
      logger.error("booking_lifecycle.complete_stay_failed", {
        bookingId: stay.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  for (const experience of dueExperiences) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.experienceBooking.update({ where: { id: experience.id }, data: { status: "COMPLETED" } });
        await earnLoyaltyPointsTx(
          tx,
          experience.userId,
          experience.totalAmount.toNumber(),
          `Experience completed (booking ${experience.id})`,
        );
      });
      experiencesCompleted++;
    } catch (error) {
      logger.error("booking_lifecycle.complete_experience_failed", {
        experienceBookingId: experience.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  logger.info("booking_lifecycle.completed_run", { staysCompleted, experiencesCompleted });
  return { staysCompleted, experiencesCompleted };
}

/**
 * Reminds guests whose stay starts tomorrow. There's no "reminderSentAt"
 * column on Booking — adding one is a schema change this pass avoids where
 * it can (see the project's standing rules) — so instead this only ever
 * matches bookings whose checkInDate falls in the exact calendar-day window
 * that is "tomorrow" relative to `now`. That's naturally idempotent as long
 * as this runs at most once per day, which is the intended cron cadence
 * (see app/api/cron/booking-lifecycle/route.ts); running it twice in one
 * day would re-send the same reminder, so the cron config is the thing that
 * has to guarantee the once-a-day contract, not this function.
 */
export async function sendUpcomingBookingReminders(now: Date = new Date()) {
  const { start, end } = calendarDayRange(REMINDER_DAYS_BEFORE_CHECKIN, now);

  const bookings = await prisma.booking.findMany({
    where: { status: "CONFIRMED", checkInDate: { gte: start, lt: end } },
    include: {
      user: { select: { firstName: true, email: true } },
      property: { select: { name: true, address: true } },
    },
  });

  let sent = 0;
  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  for (const booking of bookings) {
    try {
      await EmailService.sendBookingReminder(booking.user.email, {
        guestName: booking.user.firstName,
        propertyName: booking.property.name,
        bookingNumber: booking.bookingNumber,
        checkInDate: booking.checkInDate,
        address: booking.property.address,
        confirmationUrl: `${origin}/booking/confirmation/${booking.id}`,
      });
      sent++;
    } catch (error) {
      logger.error("booking_lifecycle.send_reminder_failed", {
        bookingId: booking.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  logger.info("booking_lifecycle.reminders_sent", { sent });
  return { sent };
}

/**
 * Prompts guests to review a stay a few days after checkout. Same
 * calendar-day-window idempotency reasoning as sendUpcomingBookingReminders
 * above — no schema field to mark "already reminded", so this only matches
 * checkouts that happened exactly REVIEW_REMINDER_DAYS_AFTER_CHECKOUT days
 * ago and relies on the cron running at most once daily. `review: null`
 * additionally skips anyone who has already reviewed the stay by then.
 */
export async function sendReviewReminders(now: Date = new Date()) {
  const { start, end } = calendarDayRange(-REVIEW_REMINDER_DAYS_AFTER_CHECKOUT, now);

  const bookings = await prisma.booking.findMany({
    where: {
      status: { in: ["COMPLETED", "CONFIRMED"] },
      checkOutDate: { gte: start, lt: end },
      review: null,
    },
    include: {
      user: { select: { firstName: true, email: true } },
      property: { select: { name: true, slug: true } },
    },
  });

  let sent = 0;
  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  for (const booking of bookings) {
    try {
      await EmailService.sendReviewReminder(booking.user.email, {
        guestName: booking.user.firstName,
        propertyName: booking.property.name,
        reviewUrl: `${origin}/dashboard/reviews?bookingId=${booking.id}`,
      });
      sent++;
    } catch (error) {
      logger.error("booking_lifecycle.send_review_reminder_failed", {
        bookingId: booking.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  logger.info("booking_lifecycle.review_reminders_sent", { sent });
  return { sent };
}
