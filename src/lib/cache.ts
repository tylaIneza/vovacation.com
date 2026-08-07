import { Prisma } from "@prisma/client";
import { redis } from "@/lib/redis";
import { logger } from "@/lib/logger";

/**
 * Application-level cache in front of expensive read queries — this is
 * deliberately a *different* layer from Next's own ISR/`revalidatePath`
 * (already used throughout `src/app/**` for page-level HTML caching, see
 * docs/Performance.md). ISR caches rendered HTML per route; this caches
 * the underlying data fetch, which matters when several different routes
 * call the same service function (e.g. featured properties showing up on
 * both the homepage and a dedicated listing page) or when many concurrent
 * requests hit a page mid-revalidation — ISR's own stale-while-revalidate
 * dedupes identical-route requests, not cross-route ones calling the same
 * query. Complements ISR; doesn't replace it.
 *
 * Falls back to calling `fetcher` directly (no caching) when Redis isn't
 * configured — same graceful-degradation contract as everywhere else
 * Redis is used in this app (rate-limit.ts, the email queue).
 */

/**
 * Cached values are frequently raw Prisma rows (Decimal price fields, Date
 * fields) — a plain `JSON.stringify`/`JSON.parse` round-trip would
 * silently turn a Decimal into a bare string (breaking any consumer that
 * calls `.toNumber()` on what it thinks is still a Decimal) and turn a
 * Date into an ISO string (breaking any consumer that calls Date methods
 * on it). This replacer/reviver pair preserves both across the round-trip
 * without requiring every cached function to pre-flatten its return shape
 * — deliberately hand-rolled rather than pulling in a superjson-style
 * dependency for this one concern (see the "don't introduce unnecessary
 * dependencies" rule).
 *
 * The Date heuristic (a strict ISO-8601-with-milliseconds regex, exactly
 * what `Date.prototype.toJSON()` produces) accepts the small risk of a
 * plain string field that happens to coincidentally match that exact
 * format — none of this app's cached data has date-shaped string fields
 * (slugs, titles, currency codes, image URLs), so in practice this is
 * exact, not just heuristic.
 */
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const DECIMAL_TAG = "$decimal";

function cacheReplacer(_key: string, value: unknown) {
  if (value instanceof Prisma.Decimal) return { [DECIMAL_TAG]: value.toString() };
  return value;
}

function cacheReviver(_key: string, value: unknown) {
  if (value && typeof value === "object" && DECIMAL_TAG in value) {
    return new Prisma.Decimal((value as Record<string, string>)[DECIMAL_TAG]);
  }
  if (typeof value === "string" && ISO_DATE_RE.test(value)) return new Date(value);
  return value;
}

function serialize(value: unknown): string {
  return JSON.stringify(value, cacheReplacer);
}

function deserialize<T>(raw: string): T {
  return JSON.parse(raw, cacheReviver) as T;
}

const memoryCache = new Map<string, { value: unknown; expiresAt: number }>();

interface CacheCounters {
  hits: number;
  misses: number;
}
const memoryCounters = new Map<string, CacheCounters>();

async function incrementCounter(key: string, field: "hits" | "misses") {
  if (redis) {
    await redis.hincrby(`cache-metrics:${key}`, field, 1);
    return;
  }
  const counters = memoryCounters.get(key) ?? { hits: 0, misses: 0 };
  counters[field]++;
  memoryCounters.set(key, counters);
}

/** Reads back the hit/miss counters `cached()` maintains — powers the
 * cache-metrics section of /admin (see Section 11's dashboard addition).
 * Counter *keys* are the small, fixed set this file's own callers use
 * (see CACHE_KEYS below), not user input — safe to enumerate. */
export async function getCacheMetrics(keys: string[]): Promise<Record<string, CacheCounters>> {
  const result: Record<string, CacheCounters> = {};
  if (redis) {
    await Promise.all(
      keys.map(async (key) => {
        const raw = await redis!.hgetall(`cache-metrics:${key}`);
        result[key] = { hits: Number(raw.hits ?? 0), misses: Number(raw.misses ?? 0) };
      }),
    );
    return result;
  }
  for (const key of keys) {
    result[key] = memoryCounters.get(key) ?? { hits: 0, misses: 0 };
  }
  return result;
}

export async function cached<T>(key: string, ttlSeconds: number, fetcher: () => Promise<T>): Promise<T> {
  if (redis) {
    try {
      const hit = await redis.get(key);
      if (hit !== null) {
        await incrementCounter(key, "hits");
        return deserialize<T>(hit);
      }
    } catch (error) {
      logger.warn("cache.read_failed", { key, error: error instanceof Error ? error.message : String(error) });
    }
  } else {
    const entry = memoryCache.get(key);
    if (entry && entry.expiresAt > Date.now()) {
      await incrementCounter(key, "hits");
      return entry.value as T;
    }
  }

  await incrementCounter(key, "misses");
  const value = await fetcher();

  if (redis) {
    try {
      await redis.set(key, serialize(value), "EX", ttlSeconds);
    } catch (error) {
      logger.warn("cache.write_failed", { key, error: error instanceof Error ? error.message : String(error) });
    }
  } else {
    memoryCache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  return value;
}

/** Call after any mutation that changes what a cached key would return —
 * paired with the same admin/partner actions that already call
 * `revalidatePath`/`revalidateTag` for ISR (see e.g. property approval in
 * src/actions/admin/property.actions.ts) so both cache layers invalidate
 * together. */
export async function invalidateCache(key: string): Promise<void> {
  if (redis) {
    await redis.del(key);
    return;
  }
  memoryCache.delete(key);
}

/** The fixed set of keys this app actually caches — centralized so
 * warm-up (scripts/cache/warm.ts, wired into the daily cron) and the
 * metrics dashboard both enumerate the same list instead of drifting. */
// Deliberately excludes popular destinations — getPopularDestinations in
// destination.service.ts already uses Next's own unstable_cache with tag
// invalidation, which is the more integrated choice there (a single
// revalidateTag("destinations") call already covers it); wrapping it in
// this Redis cache too would just be a second, redundant caching layer
// for the same data.
export const CACHE_KEYS = {
  featuredProperties: "cache:featured-properties",
  searchableDestinations: "cache:searchable-destinations",
  activeDeals: "cache:active-deals",
  featuredDeals: "cache:featured-deals",
  activeExperiences: "cache:active-experiences",
  adminRevenueByMonth: "cache:admin-revenue-by-month",
  adminBookingsByMonth: "cache:admin-bookings-by-month",
  adminCustomerGrowthByMonth: "cache:admin-customer-growth-by-month",
  adminTopHostsByRevenue: "cache:admin-top-hosts-by-revenue",
  adminGuestAnalytics: "cache:admin-guest-analytics",
  adminBusinessMetrics: "cache:admin-business-metrics",
} as const;

export const CACHE_TTL_SECONDS = {
  short: 5 * 60, // search-adjacent, changes often
  medium: 30 * 60, // featured/active listings
  long: 60 * 60, // analytics aggregates, admin-only, fine to lag an hour
} as const;
