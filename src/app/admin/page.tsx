import type { Metadata } from "next";
import Link from "next/link";
import { Users, CalendarCheck, DollarSign, Building2, Star, UserCog, Home, TrendingUp } from "lucide-react";
import { auth } from "@/lib/auth";
import { getAdminOverviewStats, getRecentBookings, getRecentUsers, getBookingsTrend } from "@/services/admin/stats.service";
import { StatCard } from "@/components/admin/stat-card";
import { MonthlyBarChart } from "@/components/admin/charts/monthly-bar-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";
import { formatDateRange } from "@/utils/date";
import { format } from "date-fns";
import type { BookingStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Admin overview" };
export const dynamic = "force-dynamic";

const BOOKING_BADGE: Record<BookingStatus, "default" | "secondary" | "destructive"> = {
  PENDING: "secondary",
  CONFIRMED: "default",
  COMPLETED: "default",
  CANCELLED: "destructive",
  REFUNDED: "destructive",
};

export default async function AdminOverviewPage() {
  const session = await auth();
  const [stats, recentBookings, recentUsers, trend] = await Promise.all([
    getAdminOverviewStats(),
    getRecentBookings(),
    getRecentUsers(),
    getBookingsTrend(14),
  ]);

  const firstName = session?.user?.name?.split(" ")[0];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">
          {firstName ? `Welcome back, ${firstName}` : "Overview"}
        </h1>
        <p className="text-sm text-muted-foreground">Platform-wide statistics.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label="Users"
          value={stats.totalUsers.toLocaleString()}
          icon={Users}
          tone="primary"
          hint={`${stats.totalCustomers} customers · ${stats.totalHotelOwners} hotel owners`}
        />
        <StatCard
          label="Properties"
          value={stats.totalProperties.toLocaleString()}
          icon={Building2}
          tone="secondary"
          hint={
            stats.pendingProperties > 0
              ? `${stats.approvedProperties} approved · ${stats.pendingProperties} pending`
              : `${stats.approvedProperties} approved`
          }
        />
        <StatCard
          label="Bookings"
          value={stats.totalBookings.toLocaleString()}
          icon={CalendarCheck}
          tone="accent"
          hint={`${stats.pendingBookings} pending · ${stats.confirmedBookings} confirmed`}
        />
        <StatCard
          label="Gross booking value"
          value={formatCurrency(stats.grossBookingValue)}
          icon={DollarSign}
          tone="primary"
        />
        <StatCard
          label="Reviews"
          value={stats.totalReviews.toLocaleString()}
          icon={Star}
          tone="secondary"
          hint={stats.pendingReviews > 0 ? `${stats.pendingReviews} pending approval` : undefined}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-base font-bold">
            <TrendingUp className="h-4 w-4 text-primary" />
            Bookings, last 14 days
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MonthlyBarChart data={trend} dataKey="bookings" xKey="day" color="var(--primary)" height={200} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="font-display text-base font-bold">Recent bookings</CardTitle>
            <Link href="/admin/bookings" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentBookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                No bookings yet.
              </div>
            ) : (
              <div className="space-y-2">
                {recentBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <CalendarCheck className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div>
                        <p className="font-medium">
                          {booking.user.firstName} {booking.user.lastName} · {booking.property.name}
                        </p>
                        <p className="text-muted-foreground">
                          {formatDateRange(booking.checkInDate, booking.checkOutDate)} · #{booking.bookingNumber}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium">
                        {formatCurrency(booking.totalAmount.toNumber(), booking.currency)}
                      </span>
                      <Badge variant={BOOKING_BADGE[booking.status]}>{booking.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="font-display text-base font-bold">Recent users</CardTitle>
            <Link href="/admin/users" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentUsers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                No users yet.
              </div>
            ) : (
              <div className="space-y-2">
                {recentUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      {user.role === "HOTEL_OWNER" ? (
                        <Home className="h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <UserCog className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                      <div>
                        <p className="font-medium">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-muted-foreground">{format(user.createdAt, "MMM d")}</span>
                      <Badge variant="secondary">{user.role}</Badge>
                    </div>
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
