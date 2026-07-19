import type { Metadata } from "next";
import {
  getRevenueByMonth,
  getBookingsByMonth,
  getCustomerGrowthByMonth,
  getPopularDestinations,
  getMostBookedProperties,
} from "@/services/admin/analytics.service";
import { MonthlyBarChart } from "@/components/admin/charts/monthly-bar-chart";
import { RankedBarChart } from "@/components/admin/charts/ranked-bar-chart";
import { formatCurrency } from "@/utils/currency";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const [revenue, bookings, growth, destinations, properties] = await Promise.all([
    getRevenueByMonth(),
    getBookingsByMonth(),
    getCustomerGrowthByMonth(),
    getPopularDestinations(),
    getMostBookedProperties(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Last 6 months.</p>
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
      </div>
    </div>
  );
}
