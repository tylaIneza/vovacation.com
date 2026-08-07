import type { Metadata } from "next";
import Link from "next/link";
import { CalendarX } from "lucide-react";
import { getAdminBookings } from "@/services/admin/booking.service";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BookingRowActions } from "@/components/admin/booking-row-actions";
import { formatCurrency } from "@/utils/currency";
import { formatDateRange } from "@/utils/date";

export const metadata: Metadata = { title: "Manage bookings" };
export const dynamic = "force-dynamic";

const STATUS_FILTERS = ["ALL", "PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "REFUNDED"];

interface AdminBookingsPageProps {
  searchParams: Promise<{ status?: string; search?: string }>;
}

export default async function AdminBookingsPage({ searchParams }: AdminBookingsPageProps) {
  const params = await searchParams;
  const bookings = await getAdminBookings({
    status: params.status && params.status !== "ALL" ? params.status : undefined,
    search: params.search,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Bookings</h1>
        <p className="text-sm text-muted-foreground">{bookings.length} shown (latest 100)</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((status) => (
          <Link
            key={status}
            href={status === "ALL" ? "/admin/bookings" : `/admin/bookings?status=${status}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              (params.status ?? "ALL") === status
                ? "border-primary bg-primary-50 text-primary-700"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {status}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Booking</TableHead>
              <TableHead>Guest</TableHead>
              <TableHead>Property</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <EmptyState icon={CalendarX} title="No bookings found" bordered={false} className="py-10" />
                </TableCell>
              </TableRow>
            ) : (
              bookings.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="font-medium">{booking.bookingNumber}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {booking.user.firstName} {booking.user.lastName}
                    <br />
                    <span className="text-xs">{booking.user.email}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {booking.property.name}
                    <br />
                    <span className="text-xs">{booking.room.name}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDateRange(booking.checkInDate, booking.checkOutDate)}
                  </TableCell>
                  <TableCell>{formatCurrency(booking.totalAmount.toNumber(), booking.currency)}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{booking.payment?.status ?? "PENDING"}</Badge>
                  </TableCell>
                  <TableCell>
                    <BookingRowActions
                      bookingId={booking.id}
                      status={booking.status}
                      canRefund={booking.payment?.status === "SUCCESS"}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
