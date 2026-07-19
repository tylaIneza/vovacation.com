import { redis } from "@/lib/redis";

const MAX_ATTEMPTS = 5;
const WINDOW_SECONDS = 15 * 60;

// In-memory fallback when REDIS_URL isn't configured. Per-process only —
// fine for single-instance dev/small deployments, not a distributed
// rate limit. Wire a real Redis instance for production.
const memoryAttempts = new Map<string, { count: number; expiresAt: number }>();

function key(email: string) {
  return `login-attempts:${email.toLowerCase()}`;
}

/** Returns true if this email is currently locked out from further attempts. */
export async function isLoginLocked(email: string): Promise<boolean> {
  if (redis) {
    const count = await redis.get(key(email));
    return Number(count ?? 0) >= MAX_ATTEMPTS;
  }

  const entry = memoryAttempts.get(email.toLowerCase());
  if (!entry) return false;
  if (entry.expiresAt < Date.now()) {
    memoryAttempts.delete(email.toLowerCase());
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

export async function recordFailedLogin(email: string): Promise<void> {
  if (redis) {
    const k = key(email);
    const count = await redis.incr(k);
    if (count === 1) await redis.expire(k, WINDOW_SECONDS);
    return;
  }

  const k = email.toLowerCase();
  const existing = memoryAttempts.get(k);
  if (existing && existing.expiresAt >= Date.now()) {
    existing.count += 1;
  } else {
    memoryAttempts.set(k, { count: 1, expiresAt: Date.now() + WINDOW_SECONDS * 1000 });
  }
}

export async function resetLoginAttempts(email: string): Promise<void> {
  if (redis) {
    await redis.del(key(email));
    return;
  }
  memoryAttempts.delete(email.toLowerCase());
}
