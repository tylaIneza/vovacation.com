import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { ShieldBan, TriangleAlert } from "lucide-react";
import { requirePermission, UnauthorizedError } from "@/lib/authorization";
import { getRateLimitSummary } from "@/services/admin/rate-limit-analytics.service";
import { StatCard } from "@/components/admin/stat-card";
import { RankedBarChart } from "@/components/admin/charts/ranked-bar-chart";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Rate limit activity" };
export const dynamic = "force-dynamic";

const SCOPE_LABEL: Record<string, string> = {
  LOGIN: "Login",
  REGISTRATION: "Registration",
  PASSWORD_RESET: "Password reset",
  EMAIL_VERIFICATION: "Email verification",
  WEBHOOK: "Webhook",
};

export default async function AdminRateLimitsPage() {
  try {
    await requirePermission("VIEW_AUDIT_LOGS");
  } catch (error) {
    redirect(error instanceof UnauthorizedError ? "/login?callbackUrl=/admin/rate-limits" : "/admin?forbidden=1");
  }

  const summary = await getRateLimitSummary(7);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Rate limit activity</h1>
        <p className="text-sm text-muted-foreground">
          Blocked requests only — see docs/Monitoring.md. Last {summary.windowDays} days.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard label="Blocked requests" value={summary.totalBlocked.toLocaleString()} icon={ShieldBan} tone="destructive" />
        <StatCard
          label="Suspicious IPs"
          value={summary.suspiciousIps.length.toLocaleString()}
          icon={TriangleAlert}
          hint="2+ different accounts blocked from the same IP"
          tone="accent"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border p-5">
          <h2 className="font-medium">Blocked by category</h2>
          <div className="mt-2">
            <RankedBarChart
              data={summary.byScope.map((row) => ({ scope: SCOPE_LABEL[row.scope] ?? row.scope, count: row.count }))}
              labelKey="scope"
              valueKey="count"
              color="#B42318"
            />
          </div>
        </div>

        <div className="rounded-xl border border-border p-5">
          <h2 className="font-medium">Suspicious IPs</h2>
          {summary.suspiciousIps.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">None in this window.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {summary.suspiciousIps.map((row) => (
                <div key={row.ipAddress} className="flex items-center justify-between rounded-lg border border-border p-2 text-sm">
                  <span className="font-mono">{row.ipAddress}</span>
                  <Badge variant="destructive">{row.distinctIdentifiers} accounts</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        <h2 className="font-medium">Most-blocked identifiers</h2>
        <div className="mt-2 overflow-x-auto rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Identifier</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Blocked count</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.topIdentifiers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3}>
                    <EmptyState icon={ShieldBan} title="Nothing blocked in this window" bordered={false} className="py-8" />
                  </TableCell>
                </TableRow>
              ) : (
                summary.topIdentifiers.map((row) => (
                  <TableRow key={`${row.identifier}-${row.scope}`}>
                    <TableCell className="font-mono text-xs">{row.identifier}</TableCell>
                    <TableCell className="text-muted-foreground">{SCOPE_LABEL[row.scope] ?? row.scope}</TableCell>
                    <TableCell className="text-right">{row.count}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div>
        <h2 className="font-medium">Recent events</h2>
        <div className="mt-2 overflow-x-auto rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Identifier</TableHead>
                <TableHead>IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.recentEvents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <EmptyState icon={ShieldBan} title="No recent events" bordered={false} className="py-8" />
                  </TableCell>
                </TableRow>
              ) : (
                summary.recentEvents.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {format(event.createdAt, "MMM d, yyyy HH:mm")}
                    </TableCell>
                    <TableCell>{SCOPE_LABEL[event.scope] ?? event.scope}</TableCell>
                    <TableCell className="font-mono text-xs">{event.identifier}</TableCell>
                    <TableCell className="text-muted-foreground">{event.ipAddress ?? "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
