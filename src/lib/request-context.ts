import { headers } from "next/headers";

/**
 * Reads the per-request correlation id that proxy.ts (see that file) sets
 * on every request as `x-request-id`, both as a response header (for
 * clients/load balancers to correlate) and as a request header (so this
 * function — via Next's own `headers()` — can read it back out from any
 * Server Component, Server Action, or Route Handler downstream, without
 * needing a manually-threaded parameter or an AsyncLocalStorage wrapper
 * around every one of the ~40 action files).
 *
 * `headers()` throws outside a request scope (the seed script, tests
 * running functions directly) — same as the existing try/catch in
 * audit-log.ts, so this mirrors that: returns undefined rather than
 * throwing, since a missing request id should never block the caller.
 */
export async function getRequestId(): Promise<string | undefined> {
  try {
    const headerList = await headers();
    return headerList.get("x-request-id") ?? undefined;
  } catch {
    return undefined;
  }
}
