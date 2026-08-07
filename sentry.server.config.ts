import * as Sentry from "@sentry/nextjs";
import { APP_VERSION } from "@/lib/app-version";
import { sentryBeforeSend } from "@/lib/sentry-scrub";

/**
 * Node.js runtime init — imported from src/instrumentation.ts's register()
 * only when NEXT_RUNTIME === "nodejs" (see that file). Sentry.init() with
 * an empty/undefined dsn is a documented no-op (the SDK logs a notice and
 * disables itself) — same "runs without credentials configured" contract
 * as stripe.ts/cloudinary.ts/redis.ts elsewhere in this codebase, so no
 * extra `if (dsn)` gating is needed here.
 */
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  release: APP_VERSION,
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.2 : 1.0,
  beforeSend: sentryBeforeSend,
  // Groups duplicate errors by their real stack trace fingerprint —
  // Sentry's default server-side fingerprinting already does this; no
  // custom fingerprint rules needed unless a specific noisy error shows up
  // in practice (see docs/Monitoring.md for how to add one later).
});
