import * as Sentry from "@sentry/nextjs";
import { APP_VERSION } from "@/lib/app-version";
import { sentryBeforeSend } from "@/lib/sentry-scrub";

/**
 * Edge runtime init (proxy.ts and any route explicitly opting into
 * `runtime: "edge"`) — imported from src/instrumentation.ts's register()
 * only when NEXT_RUNTIME === "edge". A smaller SDK surface than the Node
 * config (no filesystem/OS integrations, which don't exist on Edge), same
 * no-op-without-dsn contract otherwise.
 */
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  release: APP_VERSION,
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.2 : 1.0,
  beforeSend: sentryBeforeSend,
});
