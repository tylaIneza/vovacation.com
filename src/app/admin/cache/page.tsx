import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Database, TrendingUp } from "lucide-react";
import { requirePermission, UnauthorizedError } from "@/lib/authorization";
import { getCacheMetrics, CACHE_KEYS } from "@/lib/cache";
import { redis } from "@/lib/redis";
import { StatCard } from "@/components/admin/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Cache metrics" };
export const dynamic = "force-dynamic";

// The concrete keys this app actually populates — CACHE_KEYS holds the
// prefixes, real entries append the param each cached function was called
// with (see src/lib/cache.ts's callers). Listed explicitly here rather
// than derived, since deriving them would mean either scanning Redis with
// KEYS (expensive, blocks the server, avoided everywhere else in this
// app) or duplicating each call site's actual argument.
const TRACKED_KEYS: { label: string; key: string }[] = [
  { label: "Featured properties", key: `${CACHE_KEYS.featuredProperties}:8` },
  { label: "Searchable destinations", key: `${CACHE_KEYS.searchableDestinations}:50` },
  { label: "Active deals (all)", key: `${CACHE_KEYS.activeDeals}:all` },
  { label: "Featured deals", key: `${CACHE_KEYS.featuredDeals}:3` },
  { label: "Active experiences", key: CACHE_KEYS.activeExperiences },
  { label: "Admin: revenue by month", key: CACHE_KEYS.adminRevenueByMonth },
  { label: "Admin: bookings by month", key: CACHE_KEYS.adminBookingsByMonth },
  { label: "Admin: customer growth", key: CACHE_KEYS.adminCustomerGrowthByMonth },
  { label: "Admin: top hosts by revenue", key: `${CACHE_KEYS.adminTopHostsByRevenue}:6` },
  { label: "Admin: guest analytics", key: `${CACHE_KEYS.adminGuestAnalytics}:6` },
];

export default async function AdminCachePage() {
  try {
    await requirePermission("VIEW_AUDIT_LOGS");
  } catch (error) {
    redirect(error instanceof UnauthorizedError ? "/login?callbackUrl=/admin/cache" : "/admin?forbidden=1");
  }

  const metrics = await getCacheMetrics(TRACKED_KEYS.map((k) => k.key));
  const totalHits = Object.values(metrics).reduce((sum, m) => sum + m.hits, 0);
  const totalMisses = Object.values(metrics).reduce((sum, m) => sum + m.misses, 0);
  const hitRate = totalHits + totalMisses > 0 ? Math.round((totalHits / (totalHits + totalMisses)) * 1000) / 10 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Cache metrics</h1>
        <p className="text-sm text-muted-foreground">
          {redis ? "Redis-backed" : "In-process fallback — no REDIS_URL configured, counters reset on restart"}. See
          docs/Operations.md.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Cache hit rate" value={`${hitRate}%`} icon={TrendingUp} tone="primary" />
        <StatCard label="Total hits" value={totalHits.toLocaleString()} icon={Database} tone="secondary" />
        <StatCard label="Total misses" value={totalMisses.toLocaleString()} icon={Database} tone="accent" />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cached query</TableHead>
              <TableHead className="text-right">Hits</TableHead>
              <TableHead className="text-right">Misses</TableHead>
              <TableHead className="text-right">Hit rate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {TRACKED_KEYS.map(({ label, key }) => {
              const m = metrics[key] ?? { hits: 0, misses: 0 };
              const total = m.hits + m.misses;
              const rate = total > 0 ? Math.round((m.hits / total) * 1000) / 10 : null;
              return (
                <TableRow key={key}>
                  <TableCell className="font-medium">{label}</TableCell>
                  <TableCell className="text-right">{m.hits.toLocaleString()}</TableCell>
                  <TableCell className="text-right">{m.misses.toLocaleString()}</TableCell>
                  <TableCell className="text-right">
                    {rate === null ? <Badge variant="secondary">No data</Badge> : `${rate}%`}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
