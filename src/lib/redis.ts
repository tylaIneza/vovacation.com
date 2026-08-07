import Redis from "ioredis";
import { logger } from "@/lib/logger";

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

if (redis) {
  // ioredis throws if a client has zero "error" listeners and the
  // connection fails — this is that listener. Routes through logger.error
  // (which forwards to Sentry, see logger.ts) instead of letting an
  // unhandled Redis error take the process down.
  redis.on("error", (error) => {
    logger.error("redis.connection_error", { message: error.message });
  });
}

if (redis && process.env.NODE_ENV !== "production") globalForRedis.redis = redis;
