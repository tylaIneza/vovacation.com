import type { Metadata } from "next";
import { DollarSign } from "lucide-react";
import { auth } from "@/lib/auth";
import { getMyRevenueSummary } from "@/services/partner/analytics.service";
import { StatCard } from "@/components/admin/stat-card";
import { MonthlyBarChart } from "@/components/admin/charts/monthly-bar-chart";
import { RankedBarChart } from "@/components/admin/charts/ranked-bar-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/utils/currency";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

export default async function PartnerAnalyticsPage() {
  const session = await auth();
  const ownerId = session!.user.id;
  const summary = await getMyRevenueSummary(ownerId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Revenue across all your properties, last 6 months.</p>
      </div>

      <StatCard
        label="Total revenue"
        value={formatCurrency(summary.totalRevenue)}
        icon={DollarSign}
        hint="Gross — before platform commission"
        tone="primary"
      />

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-base font-bold">Revenue, last 6 months</CardTitle>
        </CardHeader>
        <CardContent>
          <MonthlyBarChart data={summary.revenueByMonth} dataKey="revenue" color="#086A93" valueFormatter={(v) => formatCurrency(v)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-base font-bold">Top properties by revenue</CardTitle>
        </CardHeader>
        <CardContent>
          <RankedBarChart data={summary.topProperties} labelKey="property" valueKey="revenue" color="#1B4F33" />
        </CardContent>
      </Card>
    </div>
  );
}
