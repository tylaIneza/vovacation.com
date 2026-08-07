"use client";

import { useMemo, useState } from "react";
import { CalendarX, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingCard } from "@/components/dashboard/booking-card";
import { EmptyState } from "@/components/ui/empty-state";
import type { UserBooking } from "@/services/booking.service";

interface BookingHistoryProps {
  upcoming: UserBooking[];
  past: UserBooking[];
  cancelled: UserBooking[];
}

function matches(booking: UserBooking, query: string): boolean {
  const haystack = `${booking.property.name} ${booking.property.city.name} ${booking.bookingNumber}`.toLowerCase();
  return haystack.includes(query);
}

function BookingsEmptyState({ label, searching }: { label: string; searching: boolean }) {
  if (searching) {
    return <EmptyState icon={Search} title="No matching bookings" description="Try a different property or booking number." />;
  }
  return (
    <EmptyState
      icon={CalendarX}
      title={`No ${label} bookings`}
      description={label === "upcoming" ? "When you book a stay, it'll show up here." : undefined}
      action={label === "upcoming" ? { label: "Browse stays", href: "/search" } : undefined}
    />
  );
}

export function BookingHistory({ upcoming, past, cancelled }: BookingHistoryProps) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const searching = normalizedQuery.length > 0;

  const filtered = useMemo(() => {
    if (!searching) return { upcoming, past, cancelled };
    return {
      upcoming: upcoming.filter((b) => matches(b, normalizedQuery)),
      past: past.filter((b) => matches(b, normalizedQuery)),
      cancelled: cancelled.filter((b) => matches(b, normalizedQuery)),
    };
  }, [searching, normalizedQuery, upcoming, past, cancelled]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search bookings"
          placeholder="Search by property, city, or booking number"
          className="pl-9"
        />
      </div>

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming ({filtered.upcoming.length})</TabsTrigger>
          <TabsTrigger value="past">Past ({filtered.past.length})</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled ({filtered.cancelled.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          {filtered.upcoming.length === 0 ? (
            <BookingsEmptyState label="upcoming" searching={searching} />
          ) : (
            filtered.upcoming.map((booking) => <BookingCard key={booking.id} booking={booking} />)
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-4">
          {filtered.past.length === 0 ? (
            <BookingsEmptyState label="past" searching={searching} />
          ) : (
            filtered.past.map((booking) => <BookingCard key={booking.id} booking={booking} />)
          )}
        </TabsContent>

        <TabsContent value="cancelled" className="space-y-4">
          {filtered.cancelled.length === 0 ? (
            <BookingsEmptyState label="cancelled" searching={searching} />
          ) : (
            filtered.cancelled.map((booking) => <BookingCard key={booking.id} booking={booking} />)
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
