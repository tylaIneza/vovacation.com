import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  CalendarCheck,
  FileClock,
  AlertTriangle,
  CheckCircle2,
  FileEdit,
  TrendingUp,
  DollarSign,
} from "lucide-react";
import { auth } from "@/lib/auth";
import {
  getMyPropertyStats,
  getPropertiesNeedingAttention,
  getMyBookingsTrend,
  getOwnerBadgeStats,
} from "@/services/partner/property.service";
import { getMyRevenueSummary } from "@/services/partner/analytics.service";
import { StatCard } from "@/components/admin/stat-card";
import { MonthlyBarChart } from "@/components/admin/charts/monthly-bar-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";
import { formatDateRange } from "@/utils/date";
import { PARTNER_BADGE_DEFINITIONS } from "@/lib/badges";
import type { PropertyStatus, BookingStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Partner overview" };
export const dynamic = "force-dynamic";

const PROPERTY_BADGE: Record<PropertyStatus, "default" | "secondary" | "destructive"> = {
  DRAFT: "secondary",
  PENDING: "secondary",
  SUBMITTED: "secondary",
  APPROVED: "default",
  CHANGES_REQUESTED: "destructive",
  REJECTED: "destructive",
  SUSPENDED: "destructive",
  ARCHIVED: "secondary",
};

const BOOKING_BADGE: Record<BookingStatus, "default" | "secondary" | "destructive"> = {
  PENDING: "secondary",
  CONFIRMED: "default",
  COMPLETED: "default",
  CANCELLED: "destructive",
  REFUNDED: "destructive",
};

export default async function PartnerOverviewPage() {
  const session = await auth();
  const ownerId = session!.user.id;
  const [stats, needsAttention, trend, badges, revenueSummary] = await Promise.all([
    getMyPropertyStats(ownerId),
    getPropertiesNeedingAttention(ownerId),
    getMyBookingsTrend(ownerId, 14),
    getOwnerBadgeStats(ownerId),
    getMyRevenueSummary(ownerId),
  ]);

  const firstName = session?.user?.name?.split(" ")[0];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold">
              {firstName ? `Welcome back, ${firstName}` : "Overview"}
            </h1>
            {badges.map((badgeId) => (
              <Badge key={badgeId} title={PARTNER_BADGE_DEFINITIONS[badgeId].description}>
                {PARTNER_BADGE_DEFINITIONS[badgeId].label}
              </Badge>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">Your properties and bookings.</p>
        </div>
        <Button asChild>
          <Link href="/partner/dashboard/properties/new">Add property</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard
          label="Revenue"
          value={formatCurrency(revenueSummary.totalRevenue)}
          icon={DollarSign}
          hint="Last 6 months, gross"
          tone="primary"
        />
        <StatCard label="Properties" value={stats.totalProperties.toLocaleString()} icon={Building2} tone="primary" />
        <StatCard label="Live" value={stats.liveProperties.toLocaleString()} icon={CheckCircle2} tone="secondary" />
        <StatCard label="Drafts" value={stats.draftProperties.toLocaleString()} icon={FileEdit} tone="primary" />
        <StatCard
          label="Awaiting review"
          value={stats.submittedProperties.toLocaleString()}
          icon={FileClock}
          tone="accent"
        />
        <StatCard
          label="Changes requested"
          value={stats.changesRequestedProperties.toLocaleString()}
          icon={AlertTriangle}
          tone="destructive"
        />
        <StatCard label="Total bookings" value={stats.totalBookings.toLocaleString()} icon={CalendarCheck} tone="secondary" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
            <TrendingUp className="h-4 w-4 text-primary" />
            Bookings, last 14 days
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MonthlyBarChart data={trend} dataKey="bookings" xKey="day" color="var(--secondary)" height={200} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-base font-bold">Needs your attention</CardTitle>
          </CardHeader>
          <CardContent>
            {needsAttention.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                Nothing needs attention right now.
              </div>
            ) : (
              <div className="space-y-2">
                {needsAttention.map((property) => (
                  <Link
                    key={property.id}
                    href={`/partner/dashboard/properties/${property.id}`}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">{property.name}</p>
                      {property.rejectionReason ? (
                        <p className="text-muted-foreground">{property.rejectionReason}</p>
                      ) : null}
                    </div>
                    <Badge variant={PROPERTY_BADGE[property.status]}>{property.status}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="font-display text-base font-bold">Recent bookings</CardTitle>
            <Link href="/partner/dashboard/bookings" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {stats.recentBookings.length === 0 ? (
              <EmptyState icon={CalendarCheck} title="No bookings yet" className="py-8" />
            ) : (
              <div className="space-y-2">
                {stats.recentBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{booking.property.name}</p>
                      <p className="text-muted-foreground">
                        {booking.user.firstName} {booking.user.lastName} ·{" "}
                        {formatDateRange(booking.checkInDate, booking.checkOutDate)}
                      </p>
                    </div>
                    <Badge variant={BOOKING_BADGE[booking.status]}>{booking.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
