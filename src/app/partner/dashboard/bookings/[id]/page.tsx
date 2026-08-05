import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { getMyBookingById } from "@/services/partner/booking.service";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/utils/currency";
import { formatDateRange, nightsBetween } from "@/utils/date";

export const metadata: Metadata = { title: "Booking details" };
export const dynamic = "force-dynamic";

interface PartnerBookingDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PartnerBookingDetailPage({ params }: PartnerBookingDetailPageProps) {
  const { id } = await params;
  const session = await auth();
  const booking = await getMyBookingById(id, session!.user.id);

  if (!booking) notFound();

  const nights = nightsBetween(booking.checkInDate, booking.checkOutDate);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link
          href="/partner/dashboard/bookings"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to bookings
        </Link>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{booking.bookingNumber}</h1>
          <p className="text-sm text-muted-foreground">
            Booked {new Date(booking.createdAt).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
        <Badge variant="outline" className="text-sm">
          {booking.status}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Guest</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p className="font-medium">
            {booking.user.firstName} {booking.user.lastName}
          </p>
          <p className="text-muted-foreground">{booking.user.email}</p>
          {booking.user.phone ? <p className="text-muted-foreground">{booking.user.phone}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Stay</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <p className="font-medium">{booking.property.name}</p>
            <p className="text-muted-foreground">{booking.room.name}</p>
            {booking.property.address ? (
              <p className="text-muted-foreground">{booking.property.address}</p>
            ) : null}
          </div>
          <Separator />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Dates</p>
              <p>{formatDateRange(booking.checkInDate, booking.checkOutDate)}</p>
              <p className="text-xs text-muted-foreground">
                {nights} night{nights === 1 ? "" : "s"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Guests</p>
              <p>
                {booking.adults} adult{booking.adults === 1 ? "" : "s"}
                {booking.children > 0 ? `, ${booking.children} child${booking.children === 1 ? "" : "ren"}` : ""}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Room capacity</p>
              <p>
                {booking.room.maxGuests} guests · {booking.room.beds} bed{booking.room.beds === 1 ? "" : "s"} ·{" "}
                {booking.room.bathroomCount} bath{booking.room.bathroomCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Total</span>
            <span className="font-medium">{formatCurrency(booking.totalAmount.toNumber(), booking.currency)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Payment status</span>
            <Badge variant="secondary">{booking.payment?.status ?? "PENDING"}</Badge>
          </div>
          {booking.payment?.paidAt ? (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Paid on</span>
              <span>{new Date(booking.payment.paidAt).toLocaleDateString("en-US")}</span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {booking.review ? (
        <Card>
          <CardHeader>
            <CardTitle>Guest review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-medium">{booking.review.rating} / 5</p>
            {booking.review.comment ? <p className="text-muted-foreground">{booking.review.comment}</p> : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
