# Monitoring

Three separate tools, three separate jobs — this app deliberately doesn't
try to make one tool do all three:

- **Sentry** — error tracking. "Something broke, here's the stack trace."
- **OpenTelemetry** — performance tracing. "This request was slow, here's
  where the time went."
- **PostHog** — product analytics. "What are people actually doing."

All three are optional and env-gated, the same graceful-degradation
contract as Stripe/Cloudinary/Redis elsewhere in this app — every one of
them is a real, working integration that simply does nothing until you add
real credentials. None of them are required for local development or for
the app to build/boot.

## Sentry (error tracking)

Config: `sentry.server.config.ts`, `sentry.edge.config.ts` (project root),
`src/instrumentation-client.ts`. Loaded from `src/instrumentation.ts`'s
`register()` per-runtime. Env vars: `SENTRY_DSN` (server+edge),
`NEXT_PUBLIC_SENTRY_DSN` (client), `SENTRY_ORG`/`SENTRY_PROJECT`/
`SENTRY_AUTH_TOKEN` (build-time only, for source map upload via
`withSentryConfig` in `next.config.ts`).

**How errors reach Sentry** — two paths, covering different things:

1. **`onRequestError`** (exported from `src/instrumentation.ts`, per
   Next's own instrumentation hook) — catches anything Next's own error
   handling encounters: Server Component render errors, Route Handler
   throws, Server Action throws, Proxy throws. `context.routeType`
   distinguishes which. This is a *global* hook — no code was added to any
   of the ~40 individual Server Action files to get this coverage.
2. **`logger.ts`'s warn/error fan-out** — every existing `logger.error(...)`
   and `logger.warn(...)` call in the app (booking, payment, refund,
   auth, webhooks, Redis, database — see the event names at each call
   site) already forwards to `Sentry.captureMessage`. This covers errors
   the app *catches and handles* (path 1 above only covers errors that
   *escape* uncaught) — e.g. a Stripe API call wrapped in try/catch that
   logs and returns a friendly error to the user still reaches Sentry.

Client-side React rendering errors are captured in the existing error
boundaries (`src/components/brand/error-state.tsx`, used by every
`error.tsx`; `src/app/global-error.tsx` for the root layout) via
`Sentry.captureException` in their existing `useEffect`/render path.
Unhandled promise rejections and uncaught exceptions are captured
automatically by the Node SDK's default integrations — no extra code.

**PII scrubbing**: `src/lib/sentry-scrub.ts`'s `sentryBeforeSend`, shared
across all three configs — strips cookies entirely, redacts any
header/extra-data key matching `logger.ts`'s own `SECRET_KEY_PATTERN`
(password/secret/token/authorization/api-key), reusing that one
definition rather than a second copy.

**Release tracking**: `src/lib/app-version.ts`'s `APP_VERSION` (build-time
git SHA, falling back to `package.json`'s version) is set as `release` in
all three configs, and is the same value `/api/health`'s
`application.version` reports — one canonical answer to "what build is
this," not two that could drift.

## OpenTelemetry (performance tracing)

`registerOTel({ serviceName: "vovacation", traceExporter: "auto" })` in
`src/instrumentation.ts`'s `register()` (called unconditionally, before
the runtime-specific branches) — this single call is what makes Next's own
framework-level auto-instrumentation start emitting spans for route
handlers, Server Actions, rendering, and fetch calls. No custom per-route
wrapping was added; Next does this automatically once a TracerProvider is
registered.

`traceExporter: "auto"` reads the standard `OTEL_EXPORTER_OTLP_ENDPOINT`/
`OTEL_EXPORTER_OTLP_HEADERS`/`OTEL_EXPORTER_OTLP_PROTOCOL` env vars
directly — no app code parses these. Unset means spans are created but
never exported anywhere (no error, just no destination).

**Database query visibility**: full span-level Prisma tracing needs
Prisma's `tracing` preview feature + `@prisma/instrumentation`, a
schema/config change deliberately not made this pass. Instead,
`src/lib/prisma.ts` logs any query at or above 200ms via `logger.warn`
(which also reaches Sentry) — lighter-weight, covers "what's slow" without
the full distributed-trace correlation a real span would give.

**What this environment can't provide**: real `p95`/`p99` numbers need a
live OTel backend (Honeycomb, Grafana Tempo, Datadog, a self-hosted
otel-collector) actually receiving and aggregating the spans this SDK
emits. The instrumentation is real and complete; there's no dashboard
behind it here. See `Performance.md` and `scripts/load-test/` for how to
actually exercise and observe this against a real deployment.

## PostHog (product analytics)

`src/lib/analytics/posthog-server.ts` (Node SDK, server-side events) and
`src/lib/analytics/posthog-client.ts` + `src/components/analytics/
posthog-provider.tsx` (browser SDK, mounted once in `Providers` — see
`src/components/providers.tsx`). Env vars: `POSTHOG_KEY` (server),
`NEXT_PUBLIC_POSTHOG_KEY` (client), `POSTHOG_HOST`/
`NEXT_PUBLIC_POSTHOG_HOST` (default PostHog Cloud US).

Pageviews are captured manually (`capture_pageview: false` at init, plus a
`usePathname()`-driven effect in `PostHogProvider`) since PostHog's
automatic pageview detection only fires on full page loads, missing
client-side App Router navigations.

`posthog.identify(userId)` fires once a NextAuth session resolves
client-side, and every server-side `captureEvent()` call uses the same
user id as `distinctId` — client and server events for the same person
land on one PostHog person profile, not two.

**Event coverage** (the funnel this section's ask listed) and where each
is captured:

| Event | Where | How |
|---|---|---|
| Registration | `auth.actions.ts` (`registerUser`/`registerPartner`) | `captureEvent`, right next to the existing `logger.info("auth.registered", ...)` |
| Partner onboarding | Registration above, then submission/approval | Registration explicit; submission/approval ride the `recordAuditLog` forward below |
| Login/logout, failed logins | `auth.ts`'s NextAuth `events` + the credentials `authorize` failure paths | Via `recordAuditLog`'s forward (see below) — all three already call it |
| Admin actions | Every admin action file | Via `recordAuditLog`'s forward (see below) |
| Bookings, refunds, coupon changes, password/profile changes | Various action files | Via `recordAuditLog`'s forward (see below) |
| Checkout started | `booking.actions.ts`'s `createBooking`, right after input validation | `captureEvent` |
| Coupon usage | Same function, after a coupon successfully validates | `captureEvent` |
| Checkout completed | `booking.service.ts`'s `confirmBookingPayment` | `captureEvent` — the one place a booking actually flips PENDING→CONFIRMED, whether via Stripe webhook, the credit-only path, or the confirmation page's local-dev reconciliation fallback; firing it here instead of at each of those callers avoids double-counting |
| Payment failures | `createBooking`'s Stripe Checkout Session creation catch block | `captureEvent` |
| Wishlist | `wishlist.actions.ts`'s `toggleWishlist` | `captureEvent` |
| Reviews | `review.actions.ts`'s `createReview` | `captureEvent` |
| Searches | `hero-search-bar.tsx`, `search-destination-bar.tsx` (client-side — search is predominantly anonymous, and PostHog's client SDK manages anonymous distinct IDs itself) | `posthog.capture` |

**The `recordAuditLog` forward** (`src/lib/audit-log.ts`): every audit-log
entry with a real `actorId` also fires a PostHog event named
`audit_<action>` (e.g. `audit_booking_created`, `audit_update_admin_permissions`).
Since Section 6 already wired `recordAuditLog` into logins, failed logins,
password/profile changes, bookings, refunds, coupon changes, property
approvals/deletions, permission changes, and review moderation, this one
addition covers most of the "admin actions" and several other funnel
events without touching those call sites again — the same
"strengthen the shared choke point" approach `logger.ts`'s Sentry forward
used in Section 1. Some overlap with the explicit `captureEvent` calls
above is expected and harmless (different event names — audit trail vs.
product funnel serve different analyses).

**Funnels, retention, conversion**: not pre-built dashboards — that's
configured in PostHog itself (Insights/Funnels UI) once real event data is
flowing, not something to hard-code in this repo. The event names above
are what any funnel/retention analysis would be built from.

## Request tracing (Section 7)

`src/proxy.ts` generates a `crypto.randomUUID()` per matched request, sets
it as an `x-request-id` response header, and forwards it as a request
header so downstream code can read it back via `next/headers`' `headers()`
(`src/lib/request-context.ts`'s `getRequestId()`). `recordAuditLog` reads
this and stores it on every `AdminLog` row, correlating an audit entry
with the request that produced it.

Deliberately **not** broadened to match every route on the site — proxy's
matcher stays scoped to the same auth-gated routes
(`/dashboard`, `/admin`, `/partner`, `/checkout`, `/booking`) it already
ran on for authorization, since wrapping every request in `auth()`'s
session decode just to attach a header would add latency to the public
marketing/search/property pages this app specifically optimized for
near-static ISR rendering in an earlier pass.

True per-request "database query count" isn't implemented — it would need
an `AsyncLocalStorage` context seeded at the top of every Server
Action/Route Handler individually (~40+ files), which the "don't rewrite
architecture" instruction ruled out for this pass.
