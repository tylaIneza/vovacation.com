# Disaster Recovery

This describes what actually exists in this deployment today — a single
Next.js container (`Dockerfile`, `output: "standalone"`) plus a single
MySQL instance, optional Redis, and three third-party services (Stripe,
Cloudinary, and whichever email provider is configured — see README's
Email section). There is no multi-region failover, no read replica, no
automated blue/green deploy in this repo. The numbers below are honest
targets for that architecture, not aspirational ones for a larger
architecture this app doesn't have yet — see "Known gaps" at the end.

## Recovery objectives

| Component | RPO (max data loss) | RTO (max time to restore) |
|---|---|---|
| Database | Up to 24h (daily backup cadence — see BackupRecovery.md) | 1–2h (manual restore + verification) |
| Redis | Effectively 0 — nothing in Redis is authoritative data (see below) | Minutes (just needs a fresh instance; app runs without it, degraded) |
| Application (container) | 0 (stateless — no data lives in the container) | Minutes (redeploy the last known-good image) |
| Cloudinary-hosted images | Depends on Cloudinary's own SLA, outside this app's control | N/A — see "Known gaps" |
| Stripe payment records | 0 (Stripe is the system of record, never re-derived) | N/A — reconcile local state, don't restore Stripe itself |

If a lower database RPO is required, the fix is running `backup-database.sh`
more often than daily (the script/retention policy already supports any
cadence — see BackupRecovery.md) or adding MySQL binlog-based point-in-time
recovery, which isn't set up in this pass.

## Recovery procedures by scenario

### Database corrupted or lost

1. Provision a fresh MySQL instance (or confirm the existing one is
   reachable again).
2. `npm run backup:restore -- backups/daily/<latest>.sql.gz` (see
   BackupRecovery.md for the full procedure — this asks for confirmation
   and re-verifies the backup before touching anything).
3. `npx prisma migrate deploy` to apply any schema migrations newer than
   the backup.
4. Point `DATABASE_URL` at the restored instance (if it moved) and restart
   the app.
5. Smoke-test: sign in, load a property page, check `/api/health` reports
   `database: healthy`.
6. Reconcile payments that happened between the backup and the incident —
   `/admin/reconciliation` (see below) compares local `Payment` rows
   against live Stripe Checkout Sessions for exactly this purpose.

### Redis unreachable or lost

Nothing to restore. `src/lib/redis.ts` exports `null` when Redis isn't
configured/reachable, and every caller (`src/lib/rate-limit.ts`, the email
retry queue in `src/lib/email/queue.ts`) already falls back to an
in-process equivalent — rate limiting becomes per-process instead of
distributed, and queued emails are held in memory instead of Redis. Losing
a Redis instance mid-flight loses:

- In-flight rate-limit counters (self-heals — they just reset to zero).
- Any emails queued for retry that hadn't been sent yet (acceptable loss;
  nothing user-facing is blocked on this — see `Monitoring.md` for the
  `redis.connection_error` log event this raises).

Action: point `REDIS_URL` at a fresh instance (or unset it to run without
Redis) and restart the app. No data migration needed.

### Application container crash-looping / bad deploy

1. Roll back to the previous container image tag (this is why `APP_VERSION`
   — see `src/lib/app-version.ts` — is set to the deployed git commit SHA at
   build time: it's what you're rolling back *to*, and what shows up in
   Sentry's release tag and `/api/health`'s `application.version` so you can
   confirm which build is actually running).
2. No database rollback is implied by an application rollback — Prisma
   migrations are additive/forward-only in this project's history (see
   `prisma/migrations/`); rolling the app back to an older version whose
   code predates a migration that already ran is the one case worth
   checking by hand (grep the migration's date against the rollback
   target's deploy date) before rolling back past a migration boundary.
3. Confirm `/api/health` returns `200`/`healthy` post-rollback.

### Stripe webhook outage / missed events

`src/app/api/webhooks/stripe/route.ts` verifies and processes
`checkout.session.completed` events. If webhooks were missed (Stripe
couldn't reach the app, or the app was down):

1. **Stripe's own replay**: the Stripe Dashboard → Developers → Webhooks →
   (endpoint) → "Resend" can redeliver any event from the last 30 days.
   Since `confirmBookingPayment`/`confirmGiftCardPurchase`/
   `confirmExperienceBookingPayment` (the webhook's handlers) are all
   idempotent — they early-return once a booking is already `CONFIRMED` —
   resending a webhook that already landed is safe, not a double-charge
   risk.
2. **This app's own reconciliation tool**: `/admin/reconciliation` (see
   `src/services/admin/reconciliation.service.ts`) independently re-checks
   recent local `Payment`/`ExperiencePayment` rows against Stripe's actual
   Checkout Session status — this is the tool to run after any suspected
   webhook gap, whether or not you also use Stripe's own resend feature, to
   confirm the two sides agree.
3. Bookings paid but stuck `PENDING` locally also self-heal the next time
   the guest visits their confirmation page — see the "local-dev fallback"
   reconciliation logic already in `booking/confirmation/[bookingId]/
   page.tsx` and the experience equivalent, which re-checks the Checkout
   Session directly if the booking is still `PENDING` when the page loads.

### Cloudinary outage

Property/room/avatar images are served directly from Cloudinary's CDN (see
`next.config.ts`'s custom image loader) — the app has no local copy of
uploaded images. During a Cloudinary outage:

- Existing pages still render; `<img>` requests to `res.cloudinary.com`
  simply fail to load (broken image icons), everything else keeps working.
- New uploads (property/room images, avatars — see
  `src/actions/partner/property.actions.ts` and similar) will fail; those
  call sites already return an error to the user rather than silently
  losing the upload.
- There is no cross-provider image failover in this app. Recovery is
  waiting on Cloudinary's own incident resolution — see "Known gaps."

## Failover strategy

None is implemented — this is a single-instance deployment. The practical
failover available today is redeploying the container (stateless, fast) and
restoring the database from the most recent backup if the database itself
is what's down. A real failover strategy (standby DB replica, multi-region
app instances) is future work, not something this pass retrofits into the
architecture.

## Rollback strategy

- **Application**: redeploy the previous image tag/git SHA (see
  "Application container crash-looping" above).
- **Database migrations**: Prisma migrations in this project are additive
  (see `prisma/migrations/` — every one so far adds columns/tables/nullable
  fields, none drops data). Rolling back a migration itself (not just the
  app) would need a hand-written down-migration, which doesn't exist for
  any migration in this repo today — treat migrations as forward-only and
  roll the *application* back to a version compatible with the current
  schema instead of trying to reverse a migration.

## Known gaps (stated honestly, not glossed over)

- No automated failover or standby database — a database incident needs a
  human to run the restore procedure above.
- No point-in-time recovery below the daily/weekly/monthly backup
  granularity (see BackupRecovery.md) — a lower RPO needs binlog-based PITR,
  not set up in this pass.
- No cross-provider redundancy for Cloudinary or the configured email
  provider — an outage in either is waited out, not failed over.
- RTO figures above are estimates based on the procedures documented here,
  not measured against a real incident or a rehearsed drill in this
  environment.
