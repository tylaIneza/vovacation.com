import { headers } from "next/headers";
import { redis } from "@/lib/redis";
import { prisma } from "@/lib/prisma";
import type { RateLimitScope } from "@prisma/client";
import { logger } from "@/lib/logger";

/**
 * Generic fixed-window rate limiter — the same Redis-with-in-memory-fallback
 * shape login-rate-limit.ts already used for login lockout, generalized so
 * registration/password-reset/resend-verification can reuse it instead of
 * each hand-rolling their own counter. login-rate-limit.ts now delegates to
 * this too (see that file) — its exported functions/behavior are unchanged.
 */
const memoryAttempts = new Map<string, { count: number; expiresAt: number }>();

export async function getAttemptCount(key: string): Promise<number> {
  if (redis) {
    const count = await redis.get(key);
    return Number(count ?? 0);
  }

  const entry = memoryAttempts.get(key);
  if (!entry) return 0;
  if (entry.expiresAt < Date.now()) {
    memoryAttempts.delete(key);
    return 0;
  }
  return entry.count;
}

/** Maps this generic limiter's key prefixes (see login-rate-limit.ts and
 * auth.actions.ts's assertNotRateLimited) to the RateLimitScope enum —
 * returns null for a key shape this doesn't recognize, in which case the
 * block still happens but isn't persisted to RateLimitEvent (better than
 * guessing wrong). */
function scopeFromKey(key: string): { scope: RateLimitScope; identifier: string } | null {
  if (key.startsWith("login-attempts:")) return { scope: "LOGIN", identifier: key.slice("login-attempts:".length) };
  if (key.startsWith("auth-action:register:")) {
    return { scope: "REGISTRATION", identifier: key.slice("auth-action:register:".length) };
  }
  if (key.startsWith("auth-action:password-reset:")) {
    return { scope: "PASSWORD_RESET", identifier: key.slice("auth-action:password-reset:".length) };
  }
  if (key.startsWith("auth-action:resend-verification:")) {
    return { scope: "EMAIL_VERIFICATION", identifier: key.slice("auth-action:resend-verification:".length) };
  }
  return null;
}

/**
 * Persists a *blocked* request for the /admin/rate-limits dashboard (see
 * src/services/admin/rate-limit-analytics.service.ts) — called only when a
 * limiter actually trips, not on every check, so this table stays small.
 * Never throws: a failure here must never be why a legitimate request that
 * happened to also be rate-limited gets a worse error than "too many
 * requests" — same "audit logging can't block the real action" rule
 * audit-log.ts already follows.
 */
async function recordBlockedRequest(key: string): Promise<void> {
  const parsed = scopeFromKey(key);
  if (!parsed) return;

  let ipAddress: string | null = null;
  try {
    const headerList = await headers();
    ipAddress = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? headerList.get("x-real-ip");
  } catch {
    // headers() is only available within a request scope.
  }

  try {
    await prisma.rateLimitEvent.create({
      data: { scope: parsed.scope, identifier: parsed.identifier, ipAddress },
    });
    logger.warn("rate_limit.blocked", { scope: parsed.scope, ipAddress: ipAddress ?? undefined });
  } catch (error) {
    console.error("[rate-limit] failed to record blocked-request event:", error);
  }
}

/**
 * Same RateLimitEvent table as recordBlockedRequest above, for webhook
 * signature failures specifically — these aren't attempt-counted like
 * login/registration/reset (there's no legitimate retry pattern for a bad
 * signature), so this is called directly from the webhook route rather
 * than through isRateLimited/recordAttempt.
 */
export async function recordWebhookRejection(identifier: string, ipAddress: string | null): Promise<void> {
  try {
    await prisma.rateLimitEvent.create({ data: { scope: "WEBHOOK", identifier, ipAddress } });
  } catch (error) {
    console.error("[rate-limit] failed to record webhook-rejection event:", error);
  }
}

export async function isRateLimited(key: string, maxAttempts: number): Promise<boolean> {
  const limited = (await getAttemptCount(key)) >= maxAttempts;
  if (limited) await recordBlockedRequest(key);
  return limited;
}

export async function recordAttempt(key: string, windowSeconds: number): Promise<void> {
  if (redis) {
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, windowSeconds);
    return;
  }

  const existing = memoryAttempts.get(key);
  if (existing && existing.expiresAt >= Date.now()) {
    existing.count += 1;
  } else {
    memoryAttempts.set(key, { count: 1, expiresAt: Date.now() + windowSeconds * 1000 });
  }
}

export async function resetAttempts(key: string): Promise<void> {
  if (redis) {
    await redis.del(key);
    return;
  }
  memoryAttempts.delete(key);
}
