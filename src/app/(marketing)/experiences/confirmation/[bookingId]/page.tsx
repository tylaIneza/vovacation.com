import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import { CircleCheck, Clock } from "lucide-react";
import { auth } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { confirmExperienceBookingPayment } from "@/services/experience.service";
import { formatCurrency } from "@/utils/currency";
import { PrintButton } from "@/components/booking/print-button";
import { DownloadInvoiceButton } from "@/components/booking/download-invoice-button";

export const metadata: Metadata = { title: "Booking confirmation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

interface ExperienceConfirmationPageProps {
  params: Promise<{ bookingId: string }>;
  searchParams: Promise<{ session_id?: string }>;
}

async function getBookingForConfirmation(bookingId: string) {
  try {
    return await prisma.experienceBooking.findUnique({
      where: { id: bookingId },
      include: {
        experience: { select: { title: true, city: { select: { name: true, country: true } } } },
        payment: true,
      },
    });
  } catch {
    return null;
  }
}

export default async function ExperienceConfirmationPage({
  params,
  searchParams,
}: ExperienceConfirmationPageProps) {
  const { bookingId } = await params;
  const { session_id: sessionId } = await searchParams;
  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=/experiences/confirmation/${bookingId}`);

  let booking = await getBookingForConfirmation(bookingId);
  if (!booking) notFound();
  if (booking.userId !== session.user.id && session.user.role !== "ADMIN") notFound();

  // Local-dev fallback: reconcile directly from Stripe if the webhook hasn't
  // landed yet (normal without `stripe listen` running).
  if (booking.status === "PENDING" && sessionId) {
    try {
      const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);
      if (checkoutSession.payment_status === "paid") {
        const paymentIntentId =
          typeof checkoutSession.payment_intent === "string"
            ? checkoutSession.payment_intent
            : checkoutSession.id;
        await confirmExperienceBookingPayment(bookingId, paymentIntentId);
        booking = await getBookingForConfirmation(bookingId);
      }
    } catch {
      // Stripe not configured or session lookup failed — leave status as-is.
    }
  }

  if (!booking) notFound();

  const isConfirmed = booking.status === "CONFIRMED";

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col items-center text-center">
        {isConfirmed ? (
          <CircleCheck className="h-12 w-12 text-green-600" />
        ) : (
          <Clock className="h-12 w-12 text-gold-600" />
        )}
        <h1 className="mt-4 font-display text-2xl font-bold">
          {isConfirmed ? "Booking confirmed" : "Payment pending"}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {isConfirmed
            ? "A confirmation has been sent to your email."
            : "We'll confirm your booking as soon as payment completes."}
        </p>
      </div>

      <div className="mt-8 rounded-xl border border-border p-6 print:border-0">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Booking number</p>
            <p className="font-display text-lg font-semibold">{booking.bookingNumber}</p>
          </div>
          <div className="flex gap-2">
            <PrintButton />
            <DownloadInvoiceButton href={`/api/experience-bookings/${booking.id}/invoice`} />
          </div>
        </div>

        <div className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Experience</span>
            <span>{booking.experience.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Location</span>
            <span>
              {booking.experience.city.name}, {booking.experience.city.country.name}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Date</span>
            <span>
              {format(booking.date, "MMM d, yyyy")} at {booking.timeSlot}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Participants</span>
            <span>{booking.participants}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-2 font-semibold">
            <span>Total paid</span>
            <span>{formatCurrency(booking.totalAmount.toNumber(), booking.currency)}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-3 print:hidden">
        <Link href="/dashboard/experiences" className="text-sm text-primary hover:underline">
          View my experiences
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/" className="text-sm text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
