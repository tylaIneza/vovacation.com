import { NextResponse } from "next/server";
import { getFeaturedProperties } from "@/services/property.service";
import { getSearchableDestinations } from "@/services/destination.service";
import { getActiveDeals, getFeaturedDeals } from "@/services/deal.service";
import { getActiveExperiences } from "@/services/experience.service";
import { getRevenueByMonth, getBookingsByMonth, getCustomerGrowthByMonth, getTopHostsByRevenue } from "@/services/admin/analytics.service";
import { getGuestAnalyticsSummary } from "@/services/admin/guest-analytics.service";
import { logger } from "@/lib/logger";

/**
 * Proactively populates the Redis cache (see src/lib/cache.ts) for the
 * keys real traffic would otherwise populate lazily on first request —
 * useful right after a deploy or a manual cache flush, so the first real
 * visitor after either doesn't pay the uncached-query cost. Same
 * CRON_SECRET bearer-token scheme as the other cron routes; safe to call
 * more often than the TTLs need since every call here is idempotent
 * (re-populates the same keys, doesn't create anything).
 *
 *   Every 6 hours: 0 0,6,12,18 * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/cron/cache-warm
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "Cron not configured" }, { status: 501 });
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = await Promise.allSettled([
    getFeaturedProperties(8),
    getSearchableDestinations(50),
    getActiveDeals(),
    getFeaturedDeals(3),
    getActiveExperiences(),
    getRevenueByMonth(),
    getBookingsByMonth(),
    getCustomerGrowthByMonth(),
    getTopHostsByRevenue(),
    getGuestAnalyticsSummary(),
  ]);

  const warmed = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.length - warmed;

  logger.info("cron.cache_warm.run", { warmed, failed });
  return NextResponse.json({ warmed, failed, total: results.length });
}
