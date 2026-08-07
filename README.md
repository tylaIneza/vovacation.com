# VOVACATION

Global hotel and accommodation booking platform. "Your journey starts here."

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Prisma (MySQL) · Auth.js (NextAuth v5) · Stripe · Cloudinary · Redis-ready · Docker / Nginx / PM2

## Getting started

```bash
npm install
cp .env.example .env   # fill in real credentials, or leave placeholders for now
npx prisma generate
npm run dev
```

Without a reachable MySQL database, the app still runs — auth and booking flows
need `DATABASE_URL`, but the marketing pages render gracefully with empty data.

### With a local database

Via Docker:

```bash
docker compose up -d db redis
npx prisma migrate dev
npm run db:seed
npm run dev
```

Via a local MySQL/MariaDB install (e.g. XAMPP) — connect as root and run:

```sql
CREATE DATABASE IF NOT EXISTS vovacation;
CREATE USER IF NOT EXISTS 'vovacation'@'%' IDENTIFIED BY 'vovacation';
GRANT ALL PRIVILEGES ON *.* TO 'vovacation'@'%'; -- broad grant so `prisma migrate dev` can create its shadow DB
FLUSH PRIVILEGES;
```

then set `DATABASE_URL="mysql://vovacation:vovacation@127.0.0.1:3306/vovacation"` in `.env`
(use `127.0.0.1`, not `localhost` — some local MySQL installs, XAMPP included, ship a
leftover anonymous `''@'localhost'` account that can shadow other users' logins over the
socket; TCP via `127.0.0.1` avoids it) and run:

```bash
npx prisma migrate dev
npm run db:seed
npm run dev
```

Seeded accounts (password shown, hash stored):
- Super Admin — `admin@vovacation.com` / `Admin123!` (promoted automatically if
  `SUPER_ADMIN_EMAIL`/`SUPER_ADMIN_PASSWORD` aren't set — see below)
- Customer — `traveler@vovacation.com` / `Traveler123!`

If login ever fails, run `npm run diagnose:login` first — it checks env,
DB connectivity, the user row, and the password hash independently of
Next.js/Auth.js, and tells you exactly which layer is broken instead of
the generic "Incorrect email or password" the UI shows for all of them.

## Scripts

- `npm run dev` / `npm run build` / `npm run start`
- `npm run lint`
- `npm run test` / `npm run test:watch` — Vitest (business logic, services, and component smoke tests)
- `npm run test:e2e` — Playwright end-to-end suite (see **Testing** below)
- `npm run db:seed` — seed countries/cities/destinations, properties, rooms, reviews, and demo accounts
- `npm run diagnose:login` — standalone login diagnostic (see above)
- `npm run generate:icons` — rasterize `public/brand/*.svg` into favicon/app-icon PNGs

## Environment variables

See `.env.example` for the full list. Validated once at server startup
(`src/instrumentation.ts` → `src/lib/env.ts`) — the process refuses to boot
with a clear error listing everything missing, rather than falling back to a
bogus value and failing confusingly later. This runs at real server start,
not at build time, so `docker build` (which has no secrets available) still
works — see the Dockerfile.

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Always | MySQL connection string |
| `NEXTAUTH_SECRET` | Always | Session signing key |
| `NEXTAUTH_URL` | Recommended | Defaults to `http://localhost:3000` if unset |
| `STRIPE_SECRET_KEY` | Production only | Payments; `stripe.ts` lazy-throws only when actually used in dev |
| `STRIPE_WEBHOOK_SECRET` | Production only | Webhook signature verification |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Production only | Client-side Stripe.js — saved payment method card entry |
| `CLOUDINARY_CLOUD_NAME`/`_API_KEY`/`_API_SECRET` | Production only | Image uploads degrade to a clear "not configured" error without them |
| `CRON_SECRET` | Production only | Bearer token for `/api/cron/booking-lifecycle` — see **Scheduled jobs** below |
| `GOOGLE_CLIENT_ID`/`_SECRET` | Optional | Google sign-in is skipped entirely if unset |
| `REDIS_URL` | Optional | Distributed login lockout + email retry queue; falls back to a per-process in-memory version otherwise |
| `RESEND_API_KEY` / `EMAIL_FROM` | Optional | Real email delivery — see **Email** below |
| `SUPER_ADMIN_EMAIL`/`_PASSWORD`/`_NAME` | Optional | One-time seed bootstrap — see "Seeded accounts" under **Getting started** |

Cloudinary/Stripe are intentionally *not* required outside production —
confirmed against this project's own local `.env`, which runs with Stripe
unset.

## Scheduled jobs

This app has no built-in job runner — `GET /api/cron/booking-lifecycle`
(bearer-token protected with `CRON_SECRET`) needs something external to call
it once a day: a system crontab entry, a CI scheduled workflow, or your
platform's own cron feature. Each run:

- Flips CONFIRMED bookings whose stay/experience date has passed to
  COMPLETED (see `booking-lifecycle.service.ts`'s `completePastBookings`) —
  the trigger point for loyalty points and referral rewards, which only
  make sense once a stay has actually happened.
- Emails guests whose check-in is tomorrow (`sendUpcomingBookingReminders`).
- Emails guests who checked out 3 days ago and haven't reviewed yet
  (`sendReviewReminders`).

The two reminder functions match on an exact calendar-day window rather
than a "reminder sent" flag (no schema field for that), so they're only
idempotent if the cron runs at most once a day — that contract lives in
whatever's scheduling the job, not in the route itself.

`GET /api/cron/fraud-scan` (same `CRON_SECRET` bearer-token scheme) runs the
rule-based fraud heuristics in `services/admin/fraud.service.ts` and writes
any new `FraudFlag` rows — see **Fraud monitoring** below. Unlike the
lifecycle job this one is idempotent by construction (each rule checks for
an existing OPEN flag with the same reason before creating another), so
running it more than once a day is harmless.

## Fraud monitoring

`/admin/fraud` — rule-based signals, not machine learning. Each rule in
`services/admin/fraud.service.ts` is a plain, readable condition: 3+
bookings by the same user within an hour, a high-value booking cancelled
within 10 minutes of being made, or 5+ referred signups from the same
referrer within a day. Flags land as `FraudFlag` rows for an admin to mark
reviewed or dismiss — nothing here blocks a booking or account
automatically. Runs daily via the cron route above, or on demand from the
dashboard's "Run scan now" button.

## Email

`src/lib/email/` — a provider-abstracted `EmailService` (booking
confirmation, booking cancellation, password reset, email verification,
partner approval, admin notifications), each with an HTML + plain-text
responsive template (`templates/`, shared layout in `templates/layout.ts`).

- **Provider**: `RESEND_API_KEY` set → sends via Resend's HTTP API directly
  (`providers/resend-provider.ts`, plain `fetch`, no SDK dependency — adding
  SendGrid/SES/Postmark is the same shape: implement `EmailProvider`,
  branch in `provider.ts`). Unset → logs to console, the same
  "runs without X until it's provisioned" pattern as Redis/Cloudinary.
- **Retry**: a failed send is queued (`lib/email/queue.ts`) and retried with
  backoff by a worker started once at server boot (`instrumentation.ts`).
  Redis-backed when `REDIS_URL` is set (survives restarts, safe under PM2
  cluster mode); otherwise an in-process array — lost on restart, same
  documented tradeoff as the login rate limiter. After 5 failed attempts a
  message is logged at `error` level with its full contents (never silently
  dropped) so an operator can resend it by hand.

## Pricing & coupons

`src/lib/pricing.ts` — pure functions, unit-tested (`pricing.test.ts`).
Checkout shows subtotal, taxes (10%), service fee (5%), a flat cleaning fee,
any coupon discount, and the grand total *before* the Stripe redirect
(`checkout-form.tsx`) — Stripe's own hosted page shows the same breakdown as
separate line items (`booking.actions.ts`), not one lump sum. Tax/fee rates
are platform-wide constants, not yet per-property configurable (no schema
field for that today).

Coupons (`Coupon` model — `minSpend`/`maxDiscount` added in migration
`20260803191855_add_coupon_min_spend_max_discount`) are previewed
client-side via `applyCouponCode` (a preview only) and re-validated
authoritatively server-side inside `createBooking` right before the charge
— a stale/expired/deactivated coupon the client previewed earlier is never
trusted for the actual price.

## Security

- **Headers** (`next.config.ts`): CSP, HSTS, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy — see `next.config.test.ts`. CSP's
  `'unsafe-eval'` is allowed in development only (React's Fast Refresh needs
  it; production never does — this was caught the hard way when a stricter
  policy silently broke hydration in dev, see the comment above the `CSP`
  constant).
- **Rate limiting** (`src/lib/rate-limit.ts`, generalized from the original
  login-only version): login (5/15min), registration, password-reset
  request, and resend-verification are all capped per email address.
- **Image upload validation** (`src/lib/image-validation.ts`): every upload
  action checks the actual decoded file signature via `sharp`, not just the
  browser-supplied MIME type — rejects SVG explicitly (can carry embedded
  script) and anything that fails to decode as a real image.
- **Structured logging** (`src/lib/logger.ts`): one JSON line per booking/
  payment/refund/login/registration/admin-change/webhook event, with secret-
  looking keys redacted. Complements, doesn't replace, the existing
  diagnostic `console.error` calls in `auth.ts`.
- **Error classes** (`src/lib/errors.ts`): `AppError`/`ValidationError`/
  `AuthorizationError`/`PaymentError`/`DatabaseError`, plus `toUserMessage()`
  to get a safe-to-display message for any thrown value (never leaks a raw
  DB/internal error to the client). Additive to, not a replacement for, the
  existing `UnauthorizedError`/`ForbiddenError` in `authorization.ts`.

## Health check

`GET /api/health` — checks database (a real query), Redis (ping, "degraded"
not "unhealthy" if simply unconfigured), Stripe config, Cloudinary config.
Returns `200` with `{ status: "healthy" | "degraded" }` or `503` with
`{ status: "unhealthy" }`. Unauthenticated by convention (load balancers/
uptime monitors hit it without credentials); every check's `detail` is a
generic string, never a raw error or connection string — the real error is
logged server-side via `logger.error`.

## Booking flow

`/hotel/[slug]` (gallery, amenities, room selection with live availability,
reviews with a rating breakdown, similar properties) → `/checkout` (auth
required — redirects to `/login?callbackUrl=...`) → Stripe Checkout Session →
`/booking/confirmation/[bookingId]`.

Checkout shows the full price breakdown (subtotal, taxes, service fee,
cleaning fee, coupon discount, grand total — see **Pricing & coupons**
above) before the Stripe redirect, and the *server* recomputes all of it
inside `createBooking` — the client-side number is display only. Double-
booking is prevented by re-checking availability **inside** the write
transaction under `Serializable` isolation (`assertRoomAvailableTx` in
`booking.service.ts`, unit-tested) — an earlier, separate availability check
is only a fast pre-check for UX, not the actual guard. A `PENDING` booking
from an abandoned checkout stops counting against availability after 30
minutes, so it can't hold a room hostage forever.

The confirmation page reconciles directly against Stripe if the webhook
hasn't landed yet (normal locally without `stripe listen` forwarding
events) — both paths funnel through the same idempotent
`confirmBookingPayment`, which also sends the booking-confirmation email
(see **Email** above). Cancelling a paid booking (`cancelBooking`) issues a
real Stripe refund before marking the payment `REFUNDED` — never the other
way around — and sends a cancellation email either way.

Needs `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` and a reachable
`DATABASE_URL` to actually complete a payment; neither is configured by
default in local dev, so this path is verified by unit tests plus the
Playwright specs (`booking.spec.ts` doesn't need Stripe — it asserts the
booking row lands as `PENDING` either way; `stripe-checkout.spec.ts` and
`cancellation-refund.spec.ts` do need it and skip themselves without it —
see **Testing** below).

## Customer dashboard

`/dashboard` (redirects to `/dashboard/bookings`) — auth-required, five
sections: **Profile** (name/phone, avatar upload via Cloudinary, password
change), **Bookings** (upcoming/past/cancelled tabs, cancel + invoice link),
**Wishlist** (heart-toggle from the property page or any wishlist card),
**Reviews** (write a review for past stays, edit/delete your own —
re-submitted for moderation on edit), **Notifications** (booking
confirmations fire automatically from `confirmBookingPayment`; mark
read/all-read).

Avatar upload needs `CLOUDINARY_CLOUD_NAME`/`CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET`;
without them it fails with a clear "not configured" error rather than crashing.

## Admin dashboard

`/admin` — `ADMIN` or `SUPER_ADMIN` role required (`src/proxy.ts` blocks the
route at the edge; every server action independently re-checks via
`src/lib/authorization.ts` — never rely on the route guard alone). Dark
sidebar, distinct from the customer dashboard.

**Role hierarchy**: `SUPER_ADMIN` > `ADMIN` > `HOTEL_OWNER` > `CUSTOMER`.
`SUPER_ADMIN` implicitly has every permission; a plain `ADMIN` only gets what's
explicitly granted via `AdminPermission` rows (managed under **Admins**,
`SUPER_ADMIN`-only). `requirePermission(permission)` is the server-side gate
every admin action calls — `canManageTarget`/`isLastSuperAdmin` in
`src/lib/authorization-rules.ts` are pure and unit-tested
(`authorization-rules.test.ts`). An `ADMIN` can never create/promote/suspend a
`SUPER_ADMIN` or another `ADMIN` (that's what `/admin/admins` is exclusively
for); the last remaining `SUPER_ADMIN` can't be demoted or suspended.

- **Overview** — users (customers/hotel-owners breakdown), properties
  (approved/pending), bookings (pending/confirmed/cancelled), gross booking
  value, reviews, recent bookings, recent users — all real queries.
- **Admins** (`SUPER_ADMIN` only) — create admins with per-permission grants,
  create additional Super Admins (extra confirmation checkbox), edit
  permissions, suspend/reactivate, link to each admin's filtered audit log.
- **Properties** — full CRUD, approve/reject/archive/delete (soft delete),
  feature toggle, photo upload + cover selection (Cloudinary), room
  management, amenity checklist.
- **Reviews** — moderation queue for pending customer reviews (approve/reject)
  — this closes a real pre-existing gap: customer-submitted reviews had no
  path to ever become publicly visible before this.
- **Bookings** — status changes, Stripe refunds.
- **Users** — role/active toggles, scoped to customers/hotel-owners only.
- **Destinations** / **Deals** — CRUD for homepage destination cards and
  checkout coupon codes.
- **Analytics** — revenue/booking-trend/customer-growth charts (Recharts,
  single validated brand hue per chart per the `dataviz` skill).
- **Audit Logs** — append-only (`AdminLog`, extended with entityType/entityId/
  IP/user-agent); no delete/edit action exists anywhere in the codebase for
  it. Login/logout/failed-login and every sensitive admin action are logged.

**Login rate limiting**: 5 failed attempts locks an email out for 15 minutes
(`src/lib/login-rate-limit.ts` — uses Redis if `REDIS_URL` is set, otherwise
an in-process fallback; fine for dev/small deployments, not distributed).

**Not built** (no spec'd data model, or explicitly deferred as a separate
project): commission/payout engine, promotions beyond coupons, SEO tools,
homepage-section/blog CMS, support ticketing, 2FA verification flow (schema
fields `twoFactorEnabled`/`twoFactorSecret` exist on `User`, ready for it).

## Search

`/search?destination=kigali&checkIn=...&checkOut=...&adults=2&type=HOTEL&amenities=Free%20Wi-Fi&rating=4&sort=price_low`
— filters (price, star rating, property type, amenities, free cancellation,
pay later, room features) and sorting all drive off the URL query string, so
results are shareable/bookmarkable. The map panel is a placeholder (no
Mapbox/Google Maps key configured yet) that plots seeded property
coordinates.

## Testing

Three layers:

1. **Unit/service** (`npm run test`) — Vitest. Pure logic (pricing, coupon
   math, availability, rate limiting) plus a handful of tests that hit the
   real dev database directly (`coupon.service.test.ts`,
   `api/health/route.test.ts`) — those use `// @vitest-environment node`
   (the project's default is `jsdom`, which is wrong for real DB sockets)
   and require `vitest.setup.ts` to load `.env` (it does, via
   `import "dotenv/config"` — without that, `DATABASE_URL` is silently
   undefined in the test process and every DB-touching test hangs on
   Prisma's bogus fallback connection string instead of failing clearly).
2. **E2E** (`npm run test:e2e`) — Playwright, `e2e/*.spec.ts`. Runs against
   a real dev server and the real dev database — **not a disposable test
   DB** — so every spec seeds data prefixed `e2e-test-` (`e2e/fixtures.ts`)
   and an `afterAll` hook deletes exactly what it created. Never point
   `PLAYWRIGHT_BASE_URL`/`DATABASE_URL` at a database with real user data
   unless you're certain the cleanup is intact.
   - Covers: registration, login, hotel search, booking + price
     transparency, sold-out rejection, partner property creation, admin
     approval.
   - `stripe-checkout.spec.ts` and `cancellation-refund.spec.ts` require a
     real Stripe **test-mode** key (`STRIPE_SECRET_KEY=sk_test_...`) and
     skip themselves (not fail) without one — a refund can't be tested
     meaningfully without a real prior charge to refund, so
     `cancellation-refund.spec.ts` creates one via a real Stripe test
     PaymentIntent rather than faking a `transactionId` Stripe would just
     reject as unknown.
   - Locally, the Playwright config reuses whatever dev server is already
     running on `PLAYWRIGHT_BASE_URL`/`localhost:3000` rather than trying to
     start a second one (Next enforces one dev instance per project
     directory); in CI it always starts fresh.
3. **CI** (`.github/workflows/ci.yml`) — every PR and push to `main` runs
   install → `prisma generate` → `prisma migrate deploy` (against a real
   MySQL 8 service container, same credentials as `docker-compose.yml`) →
   lint → typecheck → unit tests → build. Playwright is *not* wired into
   this workflow by default — it needs Stripe test-mode secrets to exercise
   its two payment-dependent specs meaningfully, which this repo doesn't
   assume every fork/clone has; add it as a second job once
   `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` test keys are configured as
   repository secrets.

## Deployment

Three supported paths, all using the same `output: "standalone"` build:

- **Docker** (`Dockerfile`, `docker-compose.yml`) — multi-stage build, runs
  as a non-root user. `docker compose up` brings up MySQL + Redis + the app
  together. The image is built *without* secrets available (no `--build-arg`
  wiring for them) — `next build` must succeed without `DATABASE_URL`/
  `STRIPE_SECRET_KEY`/etc. set, which is exactly why environment validation
  happens at server *start* (`instrumentation.ts`), not at module-import or
  build time.
- **Bare VPS** (`ecosystem.config.js` + `deploy/nginx.conf`) — PM2 cluster
  mode (`instances: "max"`) behind Nginx (HTTP→HTTPS redirect, gzip, static
  caching; SSL cert lines are commented out pending certbot). PM2 cluster
  mode is why the email retry queue and login rate limiter are Redis-backed
  when available — several Node processes share the same counters/queue.
- **Health checks**: point your load balancer / uptime monitor at
  `/api/health` (see above) — `503` means genuinely unhealthy (DB down or
  Stripe unconfigured in production), `200` covers both fully healthy and
  degraded-but-serving-traffic (e.g. Redis not configured).

Before deploying to production, set every var in the **Environment
variables** table above marked "Production only" — the app will refuse to
start otherwise (see `src/lib/env.ts`), rather than silently running with
payments or image uploads broken.

## Project structure

```
prisma/            schema.prisma, seed.ts, migrations/
src/
  app/              routes (App Router), including api/health, sitemap.ts, robots.ts
  components/       ui (shadcn), layout, brand, search, home
  features/         feature-scoped logic (auth forms + schemas)
  lib/              prisma, auth, stripe, cloudinary, redis, env, errors, logger,
                     pricing, rate-limit, image-validation, email/ (provider + templates + queue)
  services/         server-side data access (Prisma queries)
  actions/          server actions
  instrumentation.ts   startup env validation + email queue worker (see Security/Email above)
  hooks/, types/, utils/, config/, emails/
e2e/                Playwright specs + shared fixtures (see Testing above)
.github/workflows/  CI (see Testing above)
deploy/nginx.conf, Dockerfile, docker-compose.yml, ecosystem.config.js
```

## Phase 1 vs Phase 2

Phase 1 (current): admin-managed inventory — every `Property.ownerId` points
at an admin user. Phase 2 hotel-owner onboarding just points `ownerId` at the
real owner's `User` row instead; no schema migration needed.
