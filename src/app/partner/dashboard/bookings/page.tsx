import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";
import { formatDateRange } from "@/utils/date";

export const metadata: Metadata = { title: "Bookings" };
export const dynamic = "force-dynamic";

export default async function PartnerBookingsPage() {
  const session = await auth();
  const bookings = await prisma.booking.findMany({
    where: { property: { ownerId: session!.user.id } },
    include: { property: { select: { name: true } }, room: { select: { name: true } }, user: { select: { firstName: true, lastName: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Bookings</h1>
        <p className="text-sm text-muted-foreground">Bookings across all your properties.</p>
      </div>

      {bookings.length === 0 ? (
        <p className="text-sm text-muted-foreground">No bookings yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2">Guest</th>
                <th className="px-4 py-2">Property / room</th>
                <th className="px-4 py-2">Dates</th>
                <th className="px-4 py-2">Total</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">
                      {booking.user.firstName} {booking.user.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">{booking.user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    {booking.property.name} — {booking.room.name}
                  </td>
                  <td className="px-4 py-3">{formatDateRange(booking.checkInDate, booking.checkOutDate)}</td>
                  <td className="px-4 py-3">{formatCurrency(booking.totalAmount.toNumber(), booking.currency)}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline">{booking.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
