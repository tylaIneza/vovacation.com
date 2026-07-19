import type { Metadata } from "next";
import Link from "next/link";
import { Users, CalendarCheck, DollarSign, Building2, Star, UserCog, Home } from "lucide-react";
import { getAdminOverviewStats, getRecentBookings, getRecentUsers } from "@/services/admin/stats.service";
import { StatCard } from "@/components/admin/stat-card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";
import { formatDateRange } from "@/utils/date";
import { format } from "date-fns";

export const metadata: Metadata = { title: "Admin overview" };
export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [stats, recentBookings, recentUsers] = await Promise.all([
    getAdminOverviewStats(),
    getRecentBookings(),
    getRecentUsers(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Overview</h1>
        <p className="text-sm text-muted-foreground">Platform-wide statistics.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Users"
          value={stats.totalUsers.toLocaleString()}
          icon={Users}
          hint={`${stats.totalCustomers} customers · ${stats.totalHotelOwners} hotel owners`}
        />
        <StatCard
          label="Properties"
          value={stats.totalProperties.toLocaleString()}
          icon={Building2}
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
          hint={`${stats.pendingBookings} pending · ${stats.confirmedBookings} confirmed · ${stats.cancelledBookings} cancelled`}
        />
        <StatCard label="Gross booking value" value={formatCurrency(stats.grossBookingValue)} icon={DollarSign} />
        <StatCard
          label="Reviews"
          value={stats.totalReviews.toLocaleString()}
          icon={Star}
          hint={stats.pendingReviews > 0 ? `${stats.pendingReviews} pending approval` : undefined}
        />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Recent bookings</h2>
            <Link href="/admin/bookings" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
              No bookings yet.
            </div>
          ) : (
            <div className="mt-4 space-y-2">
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
                    <Badge variant="secondary">{booking.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Recent users</h2>
            <Link href="/admin/users" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </div>
          {recentUsers.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
              No users yet.
            </div>
          ) : (
            <div className="mt-4 space-y-2">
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
        </div>
      </div>
    </div>
  );
}
