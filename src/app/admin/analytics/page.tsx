import type { Metadata } from "next";
import { Users, Repeat, DollarSign, BedDouble, Undo2, XCircle, CheckCircle2, Wallet } from "lucide-react";
import {
  getRevenueByMonth,
  getBookingsByMonth,
  getCustomerGrowthByMonth,
  getPopularDestinations,
  getMostBookedProperties,
  getTopHostsByRevenue,
} from "@/services/admin/analytics.service";
import { getGuestAnalyticsSummary } from "@/services/admin/guest-analytics.service";
import { getBusinessMetricsSummary } from "@/services/admin/business-metrics.service";
import { MonthlyBarChart } from "@/components/admin/charts/monthly-bar-chart";
import { RankedBarChart } from "@/components/admin/charts/ranked-bar-chart";
import { StatCard } from "@/components/admin/stat-card";
import { formatCurrency } from "@/utils/currency";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const [revenue, bookings, growth, destinations, properties, topHosts, guestSummary, businessMetrics] = await Promise.all([
    getRevenueByMonth(),
    getBookingsByMonth(),
    getCustomerGrowthByMonth(),
    getPopularDestinations(),
    getMostBookedProperties(),
    getTopHostsByRevenue(),
    getGuestAnalyticsSummary(),
    getBusinessMetricsSummary(30),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Last 6 months (charts below); last {businessMetrics.windowDays} days (business metrics).</p>
      </div>

      <div>
        <h2 className="font-medium">Business metrics</h2>
        <div className="mt-2 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Revenue"
            value={formatCurrency(businessMetrics.totalRevenue)}
            icon={DollarSign}
            hint={`${businessMetrics.totalBookings} booking${businessMetrics.totalBookings === 1 ? "" : "s"}`}
            tone="primary"
          />
          <StatCard
            label="Avg. booking value"
            value={formatCurrency(businessMetrics.averageBookingValue)}
            icon={Wallet}
            tone="secondary"
          />
          <StatCard
            label="Occupancy rate"
            value={`${businessMetrics.occupancyRate}%`}
            icon={BedDouble}
            hint="Approximate — doesn't account for per-date blocks"
            tone="accent"
          />
          <StatCard
            label="Checkout completion"
            value={`${businessMetrics.checkoutCompletionRate}%`}
            icon={CheckCircle2}
            hint="Confirmed/completed of all bookings created"
            tone="secondary"
          />
          <StatCard label="Cancellation rate" value={`${businessMetrics.cancellationRate}%`} icon={XCircle} tone="destructive" />
          <StatCard label="Refund rate" value={`${businessMetrics.refundRate}%`} icon={Undo2} tone="destructive" hint="Of revenue in this window" />
          <StatCard
            label="Avg. customer lifetime value"
            value={formatCurrency(businessMetrics.averageCustomerLifetimeValue)}
            icon={DollarSign}
            hint={`${businessMetrics.payingCustomers} paying customer${businessMetrics.payingCustomers === 1 ? "" : "s"}, all-time`}
            tone="primary"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border p-5">
          <h2 className="font-medium">Revenue</h2>
          <div className="mt-2">
            <MonthlyBarChart
              data={revenue}
              dataKey="revenue"
              color="#086A93"
              valueFormatter={(v) => formatCurrency(v)}
            />
          </div>
        </div>

        <div className="rounded-xl border border-border p-5">
          <h2 className="font-medium">Booking trends</h2>
          <div className="mt-2">
            <MonthlyBarChart data={bookings} dataKey="bookings" color="#1B4F33" />
          </div>
        </div>

        <div className="rounded-xl border border-border p-5">
          <h2 className="font-medium">Customer growth</h2>
          <div className="mt-2">
            <MonthlyBarChart data={growth} dataKey="newCustomers" color="#A88C00" />
          </div>
        </div>

        <div className="rounded-xl border border-border p-5">
          <h2 className="font-medium">Popular destinations</h2>
          <div className="mt-2">
            <RankedBarChart data={destinations} labelKey="city" valueKey="bookings" color="#086A93" />
          </div>
        </div>

        <div className="rounded-xl border border-border p-5 lg:col-span-2">
          <h2 className="font-medium">Most booked properties</h2>
          <div className="mt-2">
            <RankedBarChart data={properties} labelKey="property" valueKey="bookings" color="#1B4F33" />
          </div>
        </div>

        <div className="rounded-xl border border-border p-5">
          <h2 className="font-medium">Top hosts by revenue</h2>
          <p className="text-xs text-muted-foreground">Gross revenue collected, not net of platform commission.</p>
          <div className="mt-2">
            <RankedBarChart
              data={topHosts.map((h) => ({ host: h.host, revenue: h.revenue }))}
              labelKey="host"
              valueKey="revenue"
              color="#086A93"
            />
          </div>
        </div>

        <div className="rounded-xl border border-border p-5">
          <h2 className="font-medium">Top guests by spend</h2>
          <div className="mt-2">
            <RankedBarChart
              data={guestSummary.topGuestsBySpend.map((g) => ({ guest: g.guest, spend: g.spend }))}
              labelKey="guest"
              valueKey="spend"
              color="#1B4F33"
            />
          </div>
        </div>
      </div>

      <div>
        <h2 className="font-medium">Guests</h2>
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard label="Guests with a booking" value={guestSummary.totalGuests.toLocaleString()} icon={Users} tone="primary" />
          <StatCard
            label="Repeat guest rate"
            value={`${guestSummary.repeatGuestRate}%`}
            icon={Repeat}
            hint={`${guestSummary.repeatGuests} guest${guestSummary.repeatGuests === 1 ? "" : "s"} with 2+ bookings`}
            tone="secondary"
          />
        </div>
      </div>
    </div>
  );
}
