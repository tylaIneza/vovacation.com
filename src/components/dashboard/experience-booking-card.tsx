import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/currency";
import { ExperienceCancelButton } from "./experience-cancel-button";
import type { UserExperienceBooking } from "@/services/experience.service";

const STATUS_VARIANT: Record<string, string> = {
  PENDING: "bg-gold-100 text-gold-800",
  CONFIRMED: "bg-green-100 text-green-800",
  CANCELLED: "bg-muted text-muted-foreground",
  COMPLETED: "bg-primary-100 text-primary-800",
  REFUNDED: "bg-muted text-muted-foreground",
};

export function ExperienceBookingCard({ booking }: { booking: UserExperienceBooking }) {
  const now = new Date();
  const isPast = booking.date < now;
  const canCancel = !isPast && (booking.status === "PENDING" || booking.status === "CONFIRMED");

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border p-4 transition-shadow duration-200 hover:shadow-sm sm:flex-row">
      <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:w-40">
        {booking.experience.image ? (
          <Image
            src={booking.experience.image}
            alt={booking.experience.title}
            fill
            sizes="160px"
            className="object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary-200 to-gold-200" />
        )}
      </div>

      <div className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link
              href={`/experiences/${booking.experience.slug}`}
              className="font-display font-semibold hover:underline"
            >
              {booking.experience.title}
            </Link>
            <p className="text-sm text-muted-foreground">
              {booking.experience.city.name}, {booking.experience.city.country.name}
            </p>
          </div>
          <Badge className={STATUS_VARIANT[booking.status] ?? ""}>{booking.status}</Badge>
        </div>

        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
          <span>
            {format(booking.date, "MMM d, yyyy")} at {booking.timeSlot}
          </span>
          <span>Booking #{booking.bookingNumber}</span>
          <span>Payment: {booking.payment?.status ?? "PENDING"}</span>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
          <p className="font-semibold">{formatCurrency(booking.totalAmount.toNumber(), booking.currency)}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/experiences/confirmation/${booking.id}`}>View invoice</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={`/api/experience-bookings/${booking.id}/invoice`} download>
                Download PDF
              </a>
            </Button>
            {canCancel ? <ExperienceCancelButton bookingId={booking.id} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
