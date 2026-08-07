import { NextResponse } from "next/server";
import { completePastBookings, sendUpcomingBookingReminders, sendReviewReminders } from "@/services/booking-lifecycle.service";
import { logger } from "@/lib/logger";

/**
 * This app has no built-in job scheduler — something external has to call
 * this route once a day (a system crontab entry, a CI scheduled workflow,
 * a platform's own cron feature). Example crontab line:
 *
 *   0 6 * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/cron/booking-lifecycle
 *
 * Bearer-token protected rather than left open, since this triggers real
 * side effects (loyalty points, referral rewards, outbound email) — unlike
 * /api/health, which is intentionally unauthenticated.
 *
 * Order matters: completePastBookings() must run before the reminder
 * functions, since sendReviewReminders() treats COMPLETED as the primary
 * signal that a stay actually happened (see that function's own comment
 * for why CONFIRMED is still included as a fallback).
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "Cron not configured" }, { status: 501 });
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const lifecycle = await completePastBookings();
  const bookingReminders = await sendUpcomingBookingReminders();
  const reviewReminders = await sendReviewReminders();

  logger.info("cron.booking_lifecycle.run", { lifecycle, bookingReminders, reviewReminders });

  return NextResponse.json({ lifecycle, bookingReminders, reviewReminders });
}
