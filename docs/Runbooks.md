# Runbooks

Step-by-step procedures for common operational tasks. Each links to the
actual script/route/page rather than re-describing it — this is the
index of "how do I do X," not a second copy of how X works internally.

## Deploy a new version

```
docker compose build
docker compose up -d
```

`Dockerfile`'s `HEALTHCHECK` hits `/api/health` — watch container health
status after `up -d`, don't assume success just because the container
started. `APP_VERSION`/`GIT_COMMIT_SHA` (`src/lib/app-version.ts`) should
be set at build time so Sentry's `release` tag and `/api/health`'s
`application.version` both reflect what's actually running — makes "did
this start at the last deploy" a one-line Sentry query, not a guess.

## Roll back a bad deploy

Redeploy the previous image tag/commit. See
`docs/DisasterRecovery.md`'s rollback section for the full procedure
including what to check before and after.

## Rotate a secret

1. Generate the new value with the provider (Stripe, Cloudinary, Google
   OAuth) or, for `NEXTAUTH_SECRET`, a new random string.
2. Update the environment (`.env` / your deployment platform's secret
   store).
3. Redeploy — `src/lib/env.ts`'s `validateEnv()` will fail startup loudly
   if the new value is missing/malformed rather than booting with a
   stale one silently.
4. Rotating `NEXTAUTH_SECRET` invalidates every existing session — every
   signed-in user gets logged out. Only do this outside of a suspected
   session-hijacking incident with a heads-up if possible.

## Run a manual database backup / restore

```
npm run backup:create      # scripts/backup/backup-database.sh
npm run backup:verify       # scripts/backup/verify-backup.sh
npm run backup:restore      # scripts/backup/restore-database.sh
npm run backup:cleanup      # scripts/backup/cleanup-backups.sh — prunes by retention policy
```

Full strategy (retention, verification tiers) in
`docs/BackupRecovery.md`. Always `backup:verify` a restore target before
trusting it, and never run `backup:restore` against production without
confirming which environment `DATABASE_URL` currently points at.

## Investigate a slow query

1. Search Sentry (or raw logs) for `database.slow_query` —
   `src/lib/prisma.ts` logs any query at or above the slow-query
   threshold with its duration and the query text.
2. Cross-reference `docs/Operations.md`'s Section 10 audit — it lists
   every N+1/unbounded query already reviewed and either fixed or
   deliberately left as-is with a stated reason. If the slow query isn't
   in that list, it's new and needs its own look.

## Clear or warm the cache

- **View cache metrics / manually invalidate**: `/admin/cache`
  (`src/app/admin/cache/page.tsx`), backed by `src/lib/cache.ts`'s
  `getCacheMetrics()`/`invalidateCache()`.
- **Force a warm-up**:
  `curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/cron/cache-warm`
  (same route the scheduled cron job calls — safe to call manually,
  idempotent).
- Cache entries also self-invalidate on the relevant admin mutation
  (property approval, deal/experience create-update-delete) — a stale
  cache after one of those actions is a bug, not expected behavior; see
  `docs/Operations.md`'s Section 11 notes for exactly which call sites
  wire this up.

## Handle a missed/failed cron run

All three cron routes (`booking-lifecycle`, `fraud-scan`, `cache-warm`)
are plain, idempotent Route Handlers behind a `CRON_SECRET` bearer token
— safe to re-run manually if a scheduled run failed or was missed:

```
curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/cron/booking-lifecycle
curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/cron/fraud-scan
curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/cron/cache-warm
```

## Refund a booking

`/admin/refunds` for the dashboard view, or directly via
`refundBookingAdmin` (`src/actions/admin/booking.actions.ts`) — issues
the Stripe refund and updates the booking's status in one action, and is
audit-logged automatically. Prefer the dashboard over calling the action
manually so the decision is made with the booking's full context visible.

## Replay a Stripe webhook

See `docs/DisasterRecovery.md`'s "Stripe webhook outage" scenario — same
procedure applies to a single missed event as to an outage window
(Stripe's dashboard can resend any individual event by ID).

## Suspend / reinstate a user

`/admin/users` → the row action toggles `deletedAt`
(`src/actions/admin/user.actions.ts`). As of Section 16, this now
actually blocks sign-in for every auth provider (previously only
incidentally worked for Credentials) — see `docs/Security.md`.

## Grant/revoke an admin permission

`/admin/admins` (`SUPER_ADMIN` only, double-gated — see
`docs/Security.md`'s authorization section) —
`src/actions/admin/admin-management.actions.ts`.
