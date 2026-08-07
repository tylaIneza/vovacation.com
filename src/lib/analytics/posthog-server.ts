import { PostHog } from "posthog-node";

/**
 * Server-side PostHog client — a single shared instance (PostHog's own
 * recommended pattern for Node: it batches events internally and flushes
 * on an interval/queue-size, so one long-lived client is correct, not a
 * per-request one). `null` until POSTHOG_KEY is configured, same
 * graceful-degradation contract as Sentry/Redis/Stripe elsewhere in this
 * app — every call site below guards on this being non-null.
 */
const globalForPostHog = globalThis as unknown as { posthog: PostHog | undefined };

export const posthogServer: PostHog | null = process.env.POSTHOG_KEY
  ? (globalForPostHog.posthog ??
    new PostHog(process.env.POSTHOG_KEY, {
      host: process.env.POSTHOG_HOST || "https://us.i.posthog.com",
      flushAt: 20,
      flushInterval: 10_000,
    }))
  : null;

if (posthogServer && process.env.NODE_ENV !== "production") globalForPostHog.posthog = posthogServer;

/**
 * Fire-and-forget product-event capture — deliberately not `await`ed by
 * callers (PostHog's client queues internally; blocking a user-facing
 * action on an analytics call would be the wrong tradeoff). Curated call
 * sites only (see docs/Monitoring.md's Analytics section for the full
 * list) — this is NOT wired into the general logger.ts the way Sentry is,
 * since most logger.info calls are operational noise (cron runs, DB
 * warnings) that PostHog's product-funnel/retention tooling has no use
 * for.
 */
export function captureEvent(distinctId: string, event: string, properties: Record<string, unknown> = {}): void {
  if (!posthogServer) return;
  posthogServer.capture({ distinctId, event, properties });
}
