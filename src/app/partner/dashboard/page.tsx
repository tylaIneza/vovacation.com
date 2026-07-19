import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CalendarCheck, FileClock, AlertTriangle } from "lucide-react";
import { auth } from "@/lib/auth";
import { getMyPropertyStats } from "@/services/partner/property.service";
import { StatCard } from "@/components/admin/stat-card";
import { Button } from "@/components/ui/button";
import { formatDateRange } from "@/utils/date";

export const metadata: Metadata = { title: "Partner overview" };
export const dynamic = "force-dynamic";

export default async function PartnerOverviewPage() {
  const session = await auth();
  const stats = await getMyPropertyStats(session!.user.id);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Overview</h1>
          <p className="text-sm text-muted-foreground">Your properties and bookings.</p>
        </div>
        <Button asChild>
          <Link href="/partner/dashboard/properties/new">Add property</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Properties" value={stats.totalProperties.toLocaleString()} icon={Building2} />
        <StatCard label="Live" value={stats.liveProperties.toLocaleString()} icon={Building2} />
        <StatCard
          label="Awaiting review"
          value={stats.submittedProperties.toLocaleString()}
          icon={FileClock}
        />
        <StatCard
          label="Changes requested"
          value={stats.changesRequestedProperties.toLocaleString()}
          icon={AlertTriangle}
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center gap-2">
          <CalendarCheck className="h-4 w-4 text-primary" />
          <h2 className="font-display text-base font-bold">Recent bookings</h2>
        </div>
        {stats.recentBookings.length === 0 ? (
          <p className="text-sm text-muted-foreground">No bookings yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {stats.recentBookings.map((booking) => (
              <div key={booking.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <p className="font-medium">{booking.property.name}</p>
                  <p className="text-muted-foreground">
                    {booking.user.firstName} {booking.user.lastName} ·{" "}
                    {formatDateRange(booking.checkInDate, booking.checkOutDate)}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">{booking.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
