import * as Sentry from "@sentry/nextjs";
import { APP_VERSION } from "@/lib/app-version";
import { sentryBeforeSend } from "@/lib/sentry-scrub";

/**
 * Client-side init — auto-loaded by Next.js (this exact filename/location
 * is a framework convention as of Next 15.3+, no manual wiring needed).
 * Uses NEXT_PUBLIC_SENTRY_DSN (not SENTRY_DSN) since only NEXT_PUBLIC_-
 * prefixed vars are inlined into the browser bundle; unset is a no-op, same
 * contract as the server/edge configs.
 */
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  release: APP_VERSION,
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.2 : 1.0,
  beforeSend: sentryBeforeSend,
});

// Required export as of the current Sentry SDK for it to instrument
// client-side route transitions (App Router navigations) as their own
// performance spans — without this, Sentry only ever saw the initial page
// load, not subsequent client-side navigation.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
