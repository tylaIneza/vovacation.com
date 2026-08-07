import { prisma } from "@/lib/prisma";

const DEFAULT_WINDOW_DAYS = 7;

/**
 * Powers /admin/rate-limits — reads from RateLimitEvent, which
 * src/lib/rate-limit.ts only writes to when a limiter actually blocks a
 * request (see that file's recordBlockedRequest/recordWebhookRejection),
 * not on every attempt. "Suspicious IPs" here means an IP that shows up
 * across multiple *identifiers* (emails) being blocked, not just a high
 * count against one — that pattern (one IP hammering many different
 * accounts) is the one routine per-account lockouts wouldn't otherwise
 * surface.
 */
export async function getRateLimitSummary(days = DEFAULT_WINDOW_DAYS) {
  try {
    const since = new Date(Date.now() - days * 86_400_000);

    const [totalBlocked, byScope, byIdentifier, recentEvents] = await Promise.all([
      prisma.rateLimitEvent.count({ where: { createdAt: { gte: since } } }),
      prisma.rateLimitEvent.groupBy({
        by: ["scope"],
        where: { createdAt: { gte: since } },
        _count: { _all: true },
      }),
      prisma.rateLimitEvent.groupBy({
        by: ["identifier", "scope"],
        where: { createdAt: { gte: since } },
        _count: { _all: true },
        orderBy: { _count: { identifier: "desc" } },
        take: 10,
      }),
      prisma.rateLimitEvent.findMany({
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    // Suspicious IP: distinct identifiers blocked from the same IP — one
    // address trying many different accounts, not one account retried a
    // lot (that's just the identifier-level count above).
    // Bounded even though this is already date-scoped — under an actual
    // attack (the exact scenario this dashboard exists to catch) the
    // window could otherwise return an unbounded number of rows (see
    // Section 10's audit in docs/Operations.md). 5000 events is generous
    // for a 7-day default window while still capping worst-case memory.
    const ipRows = await prisma.rateLimitEvent.findMany({
      where: { createdAt: { gte: since }, ipAddress: { not: null } },
      select: { ipAddress: true, identifier: true },
      take: 5000,
      orderBy: { createdAt: "desc" },
    });
    const identifiersByIp = new Map<string, Set<string>>();
    for (const row of ipRows) {
      if (!row.ipAddress) continue;
      const set = identifiersByIp.get(row.ipAddress) ?? new Set();
      set.add(row.identifier);
      identifiersByIp.set(row.ipAddress, set);
    }
    const suspiciousIps = Array.from(identifiersByIp.entries())
      .map(([ipAddress, identifiers]) => ({ ipAddress, distinctIdentifiers: identifiers.size }))
      .filter((row) => row.distinctIdentifiers >= 2)
      .sort((a, b) => b.distinctIdentifiers - a.distinctIdentifiers)
      .slice(0, 10);

    return {
      windowDays: days,
      totalBlocked,
      byScope: byScope.map((row) => ({ scope: row.scope, count: row._count._all })),
      topIdentifiers: byIdentifier.map((row) => ({
        identifier: row.identifier,
        scope: row.scope,
        count: row._count._all,
      })),
      suspiciousIps,
      recentEvents,
    };
  } catch {
    return {
      windowDays: days,
      totalBlocked: 0,
      byScope: [],
      topIdentifiers: [],
      suspiciousIps: [],
      recentEvents: [],
    };
  }
}

export type RateLimitSummary = Awaited<ReturnType<typeof getRateLimitSummary>>;
