import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Compass } from "lucide-react";
import { auth } from "@/lib/auth";
import { getUserExperienceBookings } from "@/services/experience.service";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExperienceBookingCard } from "@/components/dashboard/experience-booking-card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "My experiences", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function ExperienceBookingsEmptyState({ label }: { label: string }) {
  return (
    <EmptyState
      icon={Compass}
      title={`No ${label} experience bookings`}
      description={label === "upcoming" ? "Tours, classes, and activities you book will show up here." : undefined}
      action={label === "upcoming" ? { label: "Browse experiences", href: "/experiences" } : undefined}
    />
  );
}

export default async function DashboardExperiencesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/experiences");

  const { upcoming, past, cancelled } = await getUserExperienceBookings(session.user.id);

  return (
    <Tabs defaultValue="upcoming">
      <TabsList>
        <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
        <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
        <TabsTrigger value="cancelled">Cancelled ({cancelled.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="upcoming" className="space-y-4">
        {upcoming.length === 0 ? (
          <ExperienceBookingsEmptyState label="upcoming" />
        ) : (
          upcoming.map((booking) => <ExperienceBookingCard key={booking.id} booking={booking} />)
        )}
      </TabsContent>

      <TabsContent value="past" className="space-y-4">
        {past.length === 0 ? (
          <ExperienceBookingsEmptyState label="past" />
        ) : (
          past.map((booking) => <ExperienceBookingCard key={booking.id} booking={booking} />)
        )}
      </TabsContent>

      <TabsContent value="cancelled" className="space-y-4">
        {cancelled.length === 0 ? (
          <ExperienceBookingsEmptyState label="cancelled" />
        ) : (
          cancelled.map((booking) => <ExperienceBookingCard key={booking.id} booking={booking} />)
        )}
      </TabsContent>
    </Tabs>
  );
}
