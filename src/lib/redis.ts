import Redis from "ioredis";

const globalForRedis = globalThis as unknown as { redis: Redis | undefined };

/**
 * Redis-ready cache client. `null` until REDIS_URL is configured — callers
 * must guard on that (e.g. `await redis?.get(key)`) so the app runs without
 * Redis until it's provisioned.
 */
export const redis: Redis | null = process.env.REDIS_URL
  ? (globalForRedis.redis ??
    new Redis(process.env.REDIS_URL, { lazyConnect: true }))
  : null;

if (redis && process.env.NODE_ENV !== "production") globalForRedis.redis = redis;
