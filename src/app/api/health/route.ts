import { NextResponse } from "next/server";
import { statfsSync } from "node:fs";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { logger } from "@/lib/logger";
import { APP_VERSION } from "@/lib/app-version";

type CheckStatus = "healthy" | "degraded" | "unhealthy";
/** Section-3-standard vocabulary — kept alongside, not instead of,
 * `status` below (see `level` in the response) so nothing that already
 * parses this endpoint's `status`/`checks[x].status` field breaks. */
type HealthLevel = "healthy" | "warning" | "critical";

const STATUS_TO_LEVEL: Record<CheckStatus, HealthLevel> = {
  healthy: "healthy",
  degraded: "warning",
  unhealthy: "critical",
};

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

interface MemoryCheckResult extends CheckResult {
  rssMb: number;
  heapUsedMb: number;
  heapTotalMb: number;
  heapUsedPercent: number;
}

/** Heap-used percentage of heap-total — not "% of container memory limit",
 * which Node has no built-in way to see (that lives in cgroup limits,
 * container-orchestrator-specific). Good enough to catch a heap leak
 * trending toward OOM inside this process. */
function checkMemory(): MemoryCheckResult {
  const mem = process.memoryUsage();
  const heapUsedPercent = mem.heapTotal > 0 ? Math.round((mem.heapUsed / mem.heapTotal) * 1000) / 10 : 0;
  const status: CheckStatus = heapUsedPercent >= 95 ? "unhealthy" : heapUsedPercent >= 85 ? "degraded" : "healthy";
  return {
    status,
    detail: status !== "healthy" ? `Heap usage at ${heapUsedPercent}%` : undefined,
    rssMb: Math.round(mem.rss / 1024 / 1024),
    heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
    heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
    heapUsedPercent,
  };
}

interface DiskCheckResult extends CheckResult {
  usedPercent: number | null;
  freeGb: number | null;
}

/** `statfsSync` (stable since Node 19, no extra dependency) reports the
 * filesystem backing the app's working directory — in a container that's
 * whatever volume/layer this process's cwd sits on, not necessarily the
 * host's total disk. */
function checkDisk(): DiskCheckResult {
  try {
    const stats = statfsSync(process.cwd());
    const totalBytes = stats.blocks * stats.bsize;
    const freeBytes = stats.bfree * stats.bsize;
    const usedPercent = totalBytes > 0 ? Math.round(((totalBytes - freeBytes) / totalBytes) * 1000) / 10 : null;
    const status: CheckStatus =
      usedPercent === null ? "healthy" : usedPercent >= 95 ? "unhealthy" : usedPercent >= 85 ? "degraded" : "healthy";
    return {
      status,
      detail: status !== "healthy" && usedPercent !== null ? `Disk usage at ${usedPercent}%` : undefined,
      usedPercent,
      freeGb: Math.round((freeBytes / 1024 / 1024 / 1024) * 100) / 100,
    };
  } catch (error) {
    logger.warn("health.disk_check_failed", { error: error instanceof Error ? error.message : String(error) });
    return { status: "degraded", detail: "Disk stats unavailable on this platform", usedPercent: null, freeGb: null };
  }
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
  const memory = checkMemory();
  const disk = checkDisk();

  const checks = { database, redis: redisStatus, stripe: stripeConfig, cloudinary: cloudinaryConfig, memory, disk };
  const status = worstOf(Object.values(checks).map((check) => check.status));

  return NextResponse.json(
    {
      status,
      level: STATUS_TO_LEVEL[status],
      checks,
      application: {
        version: APP_VERSION,
        environment: process.env.NODE_ENV,
        nodeVersion: process.version,
        uptimeSeconds: Math.round(process.uptime()),
      },
      timestamp: new Date().toISOString(),
    },
    { status: status === "unhealthy" ? 503 : 200 },
  );
}
