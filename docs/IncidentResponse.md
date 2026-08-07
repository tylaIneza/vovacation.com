# Incident Response

For "how do we recover the database/Redis/Stripe state after data loss,"
see `docs/DisasterRecovery.md` instead — this doc is about *detecting and
responding* to an incident while it's happening, not the restore
procedures themselves.

## Severity levels

| Level | Definition | Example | Response |
| --- | --- | --- | --- |
| **SEV1** | Site down, or data/payment integrity at risk | DB unreachable, checkout completely broken, active security breach | Immediate, all-hands, page whoever's on call |
| **SEV2** | Major feature broken, no data risk | Search broken, image uploads failing, one payment method failing | Same-day fix, no need to wake anyone up outside hours |
| **SEV3** | Degraded but usable | Slow page loads, cache warm-up failing, non-critical email delayed | Normal priority, next business day |

## First response: where to look

1. **`GET /api/health`** — single fastest signal. `level: "critical"`
   (HTTP 503) means something core (DB, or memory ≥95%) is actually down;
   `"warning"` means degraded-but-up (Redis/Stripe/Cloudinary
   misconfigured, disk/memory elevated); `"healthy"` means the app itself
   is fine and the incident is likely upstream (Stripe, Cloudinary, DNS,
   the reverse proxy) or narrower than "the whole app."
2. **Sentry** — for anything that threw. Every Server Component, Route
   Handler, Server Action, and Proxy error is captured
   (`src/instrumentation.ts`'s `onRequestError`), plus every
   `logger.warn`/`logger.error` call app-wide forwards there too
   (`src/lib/logger.ts`). Filter by `environment`/`release` (both are set
   on every event — see `docs/Monitoring.md`).
3. **`/admin/audit-logs`** — for "who did what, when." Every
   security-relevant action (logins, bookings, refunds, admin actions,
   permission changes) is here with actor, IP, timestamp, and
   before/after diff.
4. **`x-request-id`** — every response under `/dashboard`, `/admin`,
   `/partner`, `/checkout`, `/booking` carries one (`src/proxy.ts`). If a
   user reports "it broke," ask for this header/the URL and grep it
   across logs/Sentry to find the exact request.

## Common incident types

### Payment failures / checkout broken

- Check `/api/health`'s `stripe` check first — a missing/rotated
  `STRIPE_SECRET_KEY` shows up there immediately.
- Check `/admin/reconciliation` — compares this app's `Payment` records
  against Stripe's own record of what was charged; use it to find
  drift before assuming code is at fault.
- Check the Stripe webhook: `/admin/rate-limits` shows
  `recordWebhookRejection` events if signatures are failing (usually a
  `STRIPE_WEBHOOK_SECRET` mismatch after a key rotation).

### Database issues

- `/api/health`'s `database` check confirms reachability.
- `logger.warn("database.slow_query", ...)` entries (forwarded to
  Sentry, see `src/lib/prisma.ts`) point at the specific slow query —
  cross-reference with `docs/Operations.md`'s Section 10 audit for
  whether it's a known, already-reviewed one.
- For real data loss/corruption, stop here and go to
  `docs/DisasterRecovery.md`.

### High error rate / elevated 5xx

- Sentry's issue list, filtered to the current release (`APP_VERSION`,
  `src/lib/app-version.ts`) — if the spike starts exactly at a deploy,
  it's that deploy; roll back (`docs/DisasterRecovery.md`'s rollback
  section) before debugging further under pressure.
- `/api/health`'s `memory`/`disk` checks — resource exhaustion produces
  errors that look unrelated to whatever actually caused them.

### Suspected fraud / abuse

- `/admin/fraud` — flags from `runFraudScan` (also runs on a schedule via
  the `fraud-scan` cron route).
- `/admin/rate-limits` — repeated blocked attempts against
  login/registration/password-reset from one IP or one IP hitting many
  accounts ("suspicious IP": 2+ distinct accounts blocked from the same
  IP).
- Every finding here should have a corresponding `/admin/audit-logs`
  trail — cross-reference before taking action (suspending a user,
  voiding a booking).

### Suspected security incident / data exposure

Treat as SEV1 regardless of apparent scope until ruled out.

1. Identify what was exposed and to whom — `/admin/audit-logs` and
   Sentry (with PII already scrubbed by `sentry-scrub.ts`, so Sentry
   itself is a safe place to search) are the two sources of truth for
   "what happened."
2. Rotate any credential that might be involved
   (`NEXTAUTH_SECRET`, Stripe keys, Cloudinary keys, `CRON_SECRET`,
   the DB password) — rotating `NEXTAUTH_SECRET` invalidates every
   existing session, which is the point if session hijacking is
   suspected.
3. If user PII was exposed, this is a notification-obligation question
   (GDPR and similar regimes) — a legal/business decision, not a
   purely technical one; escalate rather than deciding unilaterally.

## Post-incident

Every SEV1/SEV2 should end with: what happened, what was the actual root
cause (not just the symptom), what caught it (or why nothing did), and
one concrete follow-up per gap found. `/admin/audit-logs` and Sentry
together should be able to reconstruct the full timeline for any incident
that went through this app.
