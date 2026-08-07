import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { logger } from "@/lib/logger";

const adapter = new PrismaMariaDb(
  process.env.DATABASE_URL ?? "mysql://user:password@localhost:3306/vovacation",
);

/**
 * A factory function (rather than inlining `new PrismaClient(...)` at the
 * `export const prisma = globalForPrisma.prisma ?? new PrismaClient(...)`
 * call site, as this file had before) so `ReturnType<typeof
 * createPrismaClient>` can type the globalThis cache below. Without that,
 * unifying with `globalForPrisma.prisma`'s type (declared before the
 * client exists) widens the log config back to the bare `PrismaClient`
 * type and `$on`'s event-level generic inference breaks — the literal
 * `as const` on `log` alone isn't enough once a `??` with a loosely-typed
 * global is involved.
 *
 * `emit: "event"` (rather than the plain string-array form the log option
 * also accepts) is what makes `$on(...)` fire at all — otherwise Prisma
 * just writes these straight to stdout with no hook to forward them
 * anywhere. Routing through logger.error/warn means DB failures also reach
 * Sentry via that function's own fan-out (see logger.ts), without
 * duplicating that wiring here.
 */
/** Queries slower than this are worth knowing about; anything faster is
 * normal request noise and would flood the logs if logged unconditionally.
 * See docs/Performance.md for how this was chosen. */
const SLOW_QUERY_THRESHOLD_MS = 200;

function createPrismaClient() {
  const client = new PrismaClient({
    adapter,
    log: [
      { level: "warn", emit: "event" },
      { level: "error", emit: "event" },
      { level: "query", emit: "event" },
    ] as const,
  });

  client.$on("error", (event) => {
    logger.error("database.error", { message: event.message, target: event.target });
  });
  client.$on("warn", (event) => {
    if (process.env.NODE_ENV === "development") {
      logger.warn("database.warning", { message: event.message });
    }
  });
  // Full per-query span-level tracing (correlated with the OTel traces
  // registerOTel sets up — see instrumentation.ts) needs Prisma's own
  // `tracing` preview feature and @prisma/instrumentation, which isn't
  // enabled here (a schema/config change deliberately out of scope for
  // this pass — see docs/Performance.md). This is the lighter-weight
  // alternative: only queries that actually cross the slow threshold get
  // logged, which is what "slowest queries" visibility needs in practice.
  client.$on("query", (event) => {
    if (event.duration >= SLOW_QUERY_THRESHOLD_MS) {
      logger.warn("database.slow_query", { durationMs: event.duration, target: event.target, query: event.query });
    }
  });

  return client;
}

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
