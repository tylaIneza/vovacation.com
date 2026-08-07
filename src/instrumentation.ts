import type { Instrumentation } from "next";
import { registerOTel } from "@vercel/otel";

/**
 * Runs once when a new Next.js server instance starts — not at build time
 * (the Docker builder stage has no runtime secrets available, see
 * Dockerfile) and not at module-import/typecheck time. This is the correct
 * place to fail fast on missing configuration instead of the previous
 * silent-fallback behavior.
 *
 * Dynamic imports are deliberate (see Next's instrumentation docs): keeps
 * every side effect colocated here rather than at some module's top level,
 * and lets us skip Node-only code entirely on the Edge runtime.
 */
export async function register() {
  // Registers the global OTel TracerProvider — this alone is what makes
  // Next's own framework-level auto-instrumentation start emitting spans
  // for route handlers, Server Actions, rendering, and fetch calls; no
  // custom per-route wrapping needed (see docs/Monitoring.md). "auto" for
  // traceExporter resolves via standard OTEL_EXPORTER_OTLP_* env vars when
  // set, and no-ops (spans are created but never exported) when they
  // aren't — real p95/p99 dashboards require pointing OTEL_EXPORTER_OTLP_ENDPOINT
  // at an actual collector (Honeycomb/Grafana Tempo/Datadog/self-hosted),
  // which this app can specify but not provide.
  registerOTel({ serviceName: "vovacation", traceExporter: "auto" });

  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnv } = await import("@/lib/env");
    validateEnv();

    const { startEmailQueueWorker } = await import("@/lib/email/queue");
    startEmailQueueWorker();

    await import("../sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("../sentry.edge.config");
  }
}

/**
 * Captures server-side errors Next.js's own error handling encounters —
 * Server Components, Route Handlers, Server Actions, and Proxy — in one
 * global hook (context.routeType distinguishes which) instead of
 * hand-wiring Sentry.captureException into every one of the ~40 server
 * action files individually. See docs/Monitoring.md for how this
 * complements logger.ts's own warn/error → Sentry forwarding (that path
 * covers errors the app already catches and logs; this one covers errors
 * that escape entirely).
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { captureRequestError } = await import("@sentry/nextjs");
  await captureRequestError(error, request, context);
};
