import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { logger } from "@/lib/logger";

type CheckStatus = "healthy" | "degraded" | "unhealthy";
interface CheckResult {
  status: CheckStatus;
  detail?: string;
}

async function checkDatabase(): Promise<CheckResult> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: "healthy" };
  } catch (error) {
    logger.error("health.database_check_failed", { error: error instanceof Error ? error.message : String(error) });
    return { status: "unhealthy", detail: "Database unreachable" };
  }
}

async function checkRedis(): Promise<CheckResult> {
  // Redis is optional by design (see redis.ts) — a real deployment can run
  // without it, just with per-process-only rate limiting/email retry
  // instead of distributed. So "not configured" is degraded, not unhealthy.
  if (!redis) return { status: "degraded", detail: "Not configured" };
  try {
    await redis.ping();
    return { status: "healthy" };
  } catch (error) {
    logger.error("health.redis_check_failed", { error: error instanceof Error ? error.message : String(error) });
    return { status: "unhealthy", detail: "Redis configured but unreachable" };
  }
}

function checkStripeConfig(): CheckResult {
  if (!process.env.STRIPE_SECRET_KEY) return { status: "unhealthy", detail: "STRIPE_SECRET_KEY not set" };
  if (!process.env.STRIPE_WEBHOOK_SECRET) return { status: "degraded", detail: "STRIPE_WEBHOOK_SECRET not set — webhooks disabled" };
  return { status: "healthy" };
}

function checkCloudinaryConfig(): CheckResult {
  const configured =
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;
  return configured ? { status: "healthy" } : { status: "degraded", detail: "Not configured — image uploads disabled" };
}

function worstOf(statuses: CheckStatus[]): CheckStatus {
  if (statuses.includes("unhealthy")) return "unhealthy";
  if (statuses.includes("degraded")) return "degraded";
  return "healthy";
}

/**
 * Unauthenticated by convention — load balancers/uptime monitors hit this
 * without credentials. Every check returns a generic detail string only
 * (never a raw error/connection string); the real error is logged
 * server-side via logger.error for whoever's on call to look up.
 */
export async function GET() {
  const [database, redisStatus] = await Promise.all([checkDatabase(), checkRedis()]);
  const stripeConfig = checkStripeConfig();
  const cloudinaryConfig = checkCloudinaryConfig();

  const checks = { database, redis: redisStatus, stripe: stripeConfig, cloudinary: cloudinaryConfig };
  const status = worstOf(Object.values(checks).map((check) => check.status));

  return NextResponse.json(
    { status, checks, timestamp: new Date().toISOString() },
    { status: status === "unhealthy" ? 503 : 200 },
  );
}
