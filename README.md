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
- `npm run test` / `npm run test:watch` — Vitest (business logic + one component smoke test)
- `npm run db:seed` — seed countries/cities/destinations, properties, rooms, reviews, and demo accounts
- `npm run diagnose:login` — standalone login diagnostic (see above)
- `npm run generate:icons` — rasterize `public/brand/*.svg` into favicon/app-icon PNGs

## Booking flow

`/hotel/[slug]` (gallery, amenities, room selection with live availability,
reviews with a rating breakdown, similar properties) → `/checkout` (auth
required — redirects to `/login?callbackUrl=...`) → Stripe Checkout Session →
`/booking/confirmation/[bookingId]`. Double-booking is prevented server-side
by counting overlapping `PENDING`/`CONFIRMED` bookings per room
(`services/booking.service.ts`, unit-tested). The confirmation page
reconciles directly against Stripe if the webhook hasn't landed yet (normal
locally without `stripe listen` forwarding events) — both paths funnel
through the same idempotent `confirmBookingPayment`.

Needs `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` and a reachable
`DATABASE_URL` to actually complete a payment; neither is configured by
default, so this path is verified by the unit tests plus code review rather
than a live charge.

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

## Project structure

```
prisma/            schema.prisma, seed.ts
src/
  app/              routes (App Router)
  components/       ui (shadcn), layout, brand, search, home
  features/         feature-scoped logic (auth forms + schemas)
  lib/              prisma, auth, stripe, cloudinary, redis clients
  services/         server-side data access (Prisma queries)
  actions/          server actions
  hooks/, types/, utils/, config/, emails/
deploy/nginx.conf, Dockerfile, docker-compose.yml, ecosystem.config.js
```

## Phase 1 vs Phase 2

Phase 1 (current): admin-managed inventory — every `Property.ownerId` points
at an admin user. Phase 2 hotel-owner onboarding just points `ownerId` at the
real owner's `User` row instead; no schema migration needed.
