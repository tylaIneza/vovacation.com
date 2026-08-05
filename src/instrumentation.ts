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
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnv } = await import("@/lib/env");
    validateEnv();

    const { startEmailQueueWorker } = await import("@/lib/email/queue");
    startEmailQueueWorker();
  }
}
