import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/currency";
import { formatDateRange } from "@/utils/date";
import { CancelBookingButton } from "./cancel-booking-button";
import type { UserBooking } from "@/services/booking.service";

const STATUS_VARIANT: Record<string, string> = {
  PENDING: "bg-gold-100 text-gold-800",
  CONFIRMED: "bg-green-100 text-green-800",
  CANCELLED: "bg-muted text-muted-foreground",
  COMPLETED: "bg-primary-100 text-primary-800",
  REFUNDED: "bg-muted text-muted-foreground",
};

export function BookingCard({ booking }: { booking: UserBooking }) {
  const now = new Date();
  const isPast = booking.checkOutDate < now;
  const canCancel = !isPast && (booking.status === "PENDING" || booking.status === "CONFIRMED");
  const canReview = isPast && booking.status !== "CANCELLED" && !booking.review;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border p-4 transition-shadow duration-200 hover:shadow-sm sm:flex-row">
      <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:w-40">
        {booking.property.images[0] ? (
          <Image
            src={booking.property.images[0].url}
            alt={booking.property.name}
            fill
            sizes="160px"
            className="object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary-200 to-green-200" />
        )}
      </div>

      <div className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link
              href={`/hotel/${booking.property.slug}`}
              className="font-display font-semibold hover:underline"
            >
              {booking.property.name}
            </Link>
            <p className="text-sm text-muted-foreground">
              {booking.property.city.name}, {booking.property.country.name} · {booking.room.name}
            </p>
          </div>
          <Badge className={STATUS_VARIANT[booking.status] ?? ""}>{booking.status}</Badge>
        </div>

        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
          <span>{formatDateRange(booking.checkInDate, booking.checkOutDate)}</span>
          <span>Booking #{booking.bookingNumber}</span>
          <span>Payment: {booking.payment?.status ?? "PENDING"}</span>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
          <p className="font-semibold">
            {formatCurrency(booking.totalAmount.toNumber(), booking.currency)}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/booking/confirmation/${booking.id}`}>View invoice</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={`/api/bookings/${booking.id}/invoice`} download>
                Download PDF
              </a>
            </Button>
            {canReview ? (
              <Button size="sm" asChild>
                <Link href={`/dashboard/reviews?bookingId=${booking.id}`}>Write a review</Link>
              </Button>
            ) : null}
            {canCancel ? (
              <CancelBookingButton
                bookingId={booking.id}
                cancellationTier={booking.property.cancellationTier}
                amountCharged={booking.payment?.amount.toNumber() ?? booking.totalAmount.toNumber()}
                currency={booking.currency}
                checkInDate={booking.checkInDate}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
