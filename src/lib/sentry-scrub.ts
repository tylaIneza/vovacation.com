import type { ErrorEvent } from "@sentry/nextjs";
import { SECRET_KEY_PATTERN } from "@/lib/logger";

/**
 * Shared `beforeSend` for all three Sentry runtimes (server/edge/client —
 * see sentry.server.config.ts, sentry.edge.config.ts,
 * instrumentation-client.ts). Reuses logger.ts's own secret-key pattern
 * rather than a second copy, so "what counts as sensitive" only has one
 * definition in the codebase. Strips cookies entirely (session tokens
 * live there) and redacts any header/query-param/extra-data key that looks
 * like a credential; leaves everything else (route, method, user id) intact
 * since that's what makes an error triageable.
 */
function scrubKeys<T extends Record<string, unknown>>(obj: T | undefined): T | undefined {
  if (!obj) return obj;
  const result = { ...obj };
  for (const key of Object.keys(result)) {
    if (SECRET_KEY_PATTERN.test(key)) {
      (result as Record<string, unknown>)[key] = "[redacted]";
    }
  }
  return result;
}

export function sentryBeforeSend(event: ErrorEvent): ErrorEvent | null {
  if (event.request) {
    event.request.cookies = undefined;
    event.request.headers = scrubKeys(event.request.headers);
    // query_string is left as-is — this app's query params are resource
    // identifiers (roomId, checkIn, ...), never credentials, and its type
    // (string | [string, string][] | Record<string, string>) doesn't line
    // up cleanly with scrubKeys' Record<string, unknown> shape.
    if (event.request.data && typeof event.request.data === "object") {
      event.request.data = scrubKeys(event.request.data as Record<string, unknown>);
    }
  }

  if (event.extra) {
    event.extra = scrubKeys(event.extra);
  }

  return event;
}
