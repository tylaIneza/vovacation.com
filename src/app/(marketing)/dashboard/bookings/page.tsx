import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserBookings } from "@/services/booking.service";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingCard } from "@/components/dashboard/booking-card";

export const metadata: Metadata = { title: "My bookings", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
      No {label} bookings yet.
    </div>
  );
}

export default async function BookingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/bookings");

  const { upcoming, past, cancelled } = await getUserBookings(session.user.id);

  return (
    <Tabs defaultValue="upcoming">
      <TabsList>
        <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
        <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
        <TabsTrigger value="cancelled">Cancelled ({cancelled.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="upcoming" className="space-y-4">
        {upcoming.length === 0 ? (
          <EmptyState label="upcoming" />
        ) : (
          upcoming.map((booking) => <BookingCard key={booking.id} booking={booking} />)
        )}
      </TabsContent>

      <TabsContent value="past" className="space-y-4">
        {past.length === 0 ? (
          <EmptyState label="past" />
        ) : (
          past.map((booking) => <BookingCard key={booking.id} booking={booking} />)
        )}
      </TabsContent>

      <TabsContent value="cancelled" className="space-y-4">
        {cancelled.length === 0 ? (
          <EmptyState label="cancelled" />
        ) : (
          cancelled.map((booking) => <BookingCard key={booking.id} booking={booking} />)
        )}
      </TabsContent>
    </Tabs>
  );
}
