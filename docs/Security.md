# Security

Consolidated reference for how this app authenticates, authorizes, audits,
and protects itself. Individual sections have their own deeper docs
(linked below) — this page is the map, not a duplicate.

## Authentication

- **Credentials**: bcrypt (`src/lib/password.ts`, `bcryptjs`, 12 salt
  rounds) via NextAuth v5's Credentials provider (`src/lib/auth.ts`).
  Failed attempts are rate-limited per email (`src/lib/login-rate-limit.ts`)
  and audit-logged with `result: "FAILURE"`.
- **OAuth**: Google, when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are
  set (optional — the provider list is built conditionally).
- **Sessions**: JWT strategy (`session: { strategy: "jwt" }`), role
  embedded in the token/session via the `jwt`/`session` callbacks.
- **Deleted/anonymized accounts are rejected at sign-in for every
  provider** — a `signIn` callback in `auth.ts` checks `deletedAt` before
  any session is issued. Before Section 16 this only worked incidentally
  for Credentials (a deleted account's `passwordHash` is nulled); OAuth
  accounts had no such check at all. See `docs/Privacy.md`.
- **2FA**: schema-ready (`User.twoFactorEnabled`/`twoFactorSecret`), no
  verification flow implemented — a documented, not hidden, gap.

## Authorization

- **Role model**: `SUPER_ADMIN` / `ADMIN` / `HOTEL_OWNER` / `CUSTOMER`
  (`UserRole` enum). A separate `AdminPermission` table exists for
  finer-grained admin permission grants beyond the coarse role.
- **Route-level gating**: `src/proxy.ts` redirects unauthenticated/
  wrong-role requests away from `/admin`, `/partner/dashboard`,
  `/dashboard`, `/checkout`, `/booking` before any page code runs.
- **Defense in depth**: every admin/partner Server Action re-checks
  `auth()` and role itself — the proxy gate is a UX/perimeter layer, not
  the only check. `/admin/admins` (super-admin-only) is checked twice: in
  the proxy (redirects a merely-`ADMIN` session back to `/admin?forbidden=1`)
  and again in the action layer.

## Transport & headers

`next.config.ts`: a real `Content-Security-Policy` scoped to this app's
actual origins (Cloudinary images, OpenStreetMap tiles, self-hosted
fonts; no wildcard `*`), `Strict-Transport-Security` (2-year max-age,
preload), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, a restrictive
`Permissions-Policy`. Full rationale in `docs/Deployment.md`.

## Payments

Stripe only — this app never receives, stores, or logs raw card numbers.
Checkout uses Stripe Checkout Sessions (full redirect) or SetupIntent
vaulting for saved cards (`src/services/saved-payment-method.service.ts`);
`SavedPaymentMethod` only ever stores brand/last4/expiry, Stripe's own
"safe to display" metadata. The webhook route
(`src/app/api/webhooks/stripe/route.ts`) verifies Stripe's signature on
every request and rejects/logs invalid ones (`recordWebhookRejection`,
Section 8).

## Secrets & configuration

`src/lib/env.ts` validates required environment variables at server boot
(`instrumentation.ts`), not lazily — a missing `NEXTAUTH_SECRET` or
`DATABASE_URL` fails startup immediately with one clear message rather
than surfacing as an opaque runtime error later. Production additionally
requires Stripe/Cloudinary/`CRON_SECRET` to be set. `logger.ts` exports
`SECRET_KEY_PATTERN`, reused by both the structured logger and Sentry's
`beforeSend` (`src/lib/sentry-scrub.ts`) so secret-shaped values never
reach logs or error reports.

## Audit logging

`recordAuditLog` (`src/lib/audit-log.ts`) — an append-only trail (the
`AdminLog` table, originally admin-only, expanded in Section 6 to also
cover guest-facing security events) covering: logins (success/failure),
password/profile changes, bookings, cancellations/refunds, payments,
every admin CRUD action (coupons, deals, experiences, properties,
reviews), permission changes, property approvals/deletions, cookie
consent, data-export requests, and account deletion. Every row captures
timestamp, actor (nullable — a failed login against a non-existent email
has no user to attach to), IP, user agent, request ID, action,
success/failure, and a structured before/after diff where one exists.
Never exposes an update/delete path — only ever appended to. Viewable at
`/admin/audit-logs`.

## Fraud & abuse monitoring

- **Fraud scoring** (`src/services/admin/fraud.service.ts`,
  `runFraudScan`) — heuristic scan over bookings/users for suspicious
  patterns, surfaced at `/admin/fraud`. Run manually or via the
  `fraud-scan` cron route.
- **Rate limiting** (`src/lib/rate-limit.ts`) — login, registration,
  password-reset, email-verification, and webhook endpoints are all
  rate-limited. Actually-blocked attempts are persisted (`RateLimitEvent`)
  and surfaced at `/admin/rate-limits`, including a "suspicious IP" signal
  (one IP blocked across 2+ distinct accounts).

## Privacy & data protection

Full detail in `docs/Privacy.md` — cookie consent, marketing opt-in,
GDPR data export/account deletion, PII inventory, retention policy.

## Accessibility & input handling

Every Server Action validates its input with zod
(`src/features/*/schemas.ts`) before touching the database. Full WCAG
2.2 AA accessibility audit and fixes in `docs/Accessibility.md` — not a
security control, but listed here as part of the same "don't trust
unvalidated input/interaction" discipline.

## Known gaps

- No 2FA verification flow (schema-ready only).
- No nonce-based CSP — `script-src`/`style-src` need `'unsafe-inline'`
  for Next's hydration bootstrap and one inline JSON-LD block
  (`hotel/[slug]/page.tsx`); a nonce-based policy would remove this but
  needs per-request proxy wiring, a larger change than this pass. See
  `next.config.ts`'s own comment for the full reasoning.
- No automated penetration test / dependency-vulnerability scanning
  pipeline wired into CI — `npm audit` is available but not enforced as
  a gate.
