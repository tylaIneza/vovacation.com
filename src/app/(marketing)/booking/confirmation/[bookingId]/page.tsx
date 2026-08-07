import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CircleCheck, Clock } from "lucide-react";
import { auth } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { getBookingForConfirmation, confirmBookingPayment } from "@/services/booking.service";
import { formatCurrency } from "@/utils/currency";
import { formatDateRange, nightsBetween } from "@/utils/date";
import { PrintButton } from "@/components/booking/print-button";
import { DownloadInvoiceButton } from "@/components/booking/download-invoice-button";

export const metadata: Metadata = { title: "Booking confirmation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

interface ConfirmationPageProps {
  params: Promise<{ bookingId: string }>;
  searchParams: Promise<{ session_id?: string }>;
}

export default async function ConfirmationPage({ params, searchParams }: ConfirmationPageProps) {
  const { bookingId } = await params;
  const { session_id: sessionId } = await searchParams;
  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=/booking/confirmation/${bookingId}`);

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
        await confirmBookingPayment(bookingId, paymentIntentId);
        booking = await getBookingForConfirmation(bookingId);
      }
    } catch {
      // Stripe not configured or session lookup failed — leave status as-is.
    }
  }

  if (!booking) notFound();

  const nights = nightsBetween(booking.checkInDate, booking.checkOutDate);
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
            <DownloadInvoiceButton href={`/api/bookings/${booking.id}/invoice`} />
          </div>
        </div>

        <div className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Property</span>
            <span>{booking.property.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Room</span>
            <span>{booking.room.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Location</span>
            <span>
              {booking.property.city.name}, {booking.property.country.name}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Dates</span>
            <span>{formatDateRange(booking.checkInDate, booking.checkOutDate)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Guests</span>
            <span>
              {booking.adults + booking.children} guest{booking.adults + booking.children === 1 ? "" : "s"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Nights</span>
            <span>{nights}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-2 font-semibold">
            <span>Total paid</span>
            <span>{formatCurrency(booking.totalAmount.toNumber(), booking.currency)}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-3 print:hidden">
        <Link href="/dashboard/bookings" className="text-sm text-primary hover:underline">
          View my bookings
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link href="/" className="text-sm text-primary hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
