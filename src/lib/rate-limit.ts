import { redis } from "@/lib/redis";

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

export async function isRateLimited(key: string, maxAttempts: number): Promise<boolean> {
  return (await getAttemptCount(key)) >= maxAttempts;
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
