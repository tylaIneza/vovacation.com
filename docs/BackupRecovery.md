# Backup & Recovery

Scripts referenced here live in `scripts/backup/`. They require `mysqldump`,
`mysql`, and `gzip` on `PATH` — none of these are bundled into the app's own
Docker image (see `Dockerfile`; the runtime image is standalone Next.js
output only). Run them from a separate operational context: a dedicated
backup host, a CI scheduled job, or a Kubernetes CronJob using a
`mysql-client` base image.

## Strategy

| Tier | Cadence | Retention | Script |
|---|---|---|---|
| Daily | Once a day | 7 | `npm run backup:create daily` |
| Weekly | Once a week | 4 | `npm run backup:create weekly` |
| Monthly | Once a month | 12 | `npm run backup:create monthly` |

Each backup is a `mysqldump --single-transaction` (a consistent snapshot
without locking tables — this schema is InnoDB throughout, see
`prisma/schema.prisma`), gzip-compressed, written to
`backups/<tier>/vovacation-<tier>-<timestamp>.sql.gz`.

Example crontab (adjust paths for your deployment):

```cron
0 2 * * *   cd /path/to/app && npm run backup:create daily   >> /var/log/vovacation-backup.log 2>&1
0 3 * * 0   cd /path/to/app && npm run backup:create weekly  >> /var/log/vovacation-backup.log 2>&1
0 4 1 * *   cd /path/to/app && npm run backup:create monthly >> /var/log/vovacation-backup.log 2>&1
0 5 * * *   cd /path/to/app && npm run backup:cleanup        >> /var/log/vovacation-backup.log 2>&1
```

## Verification

Every backup is verified immediately after it's created (`backup-database.sh`
calls `verify-backup.sh` itself, deleting the file if verification fails
rather than leaving a silently-corrupt backup on disk). Verification has
three levels, each gating the next:

1. **gzip integrity** (`gzip -t`) — catches truncated or corrupted files.
2. **Structural sanity** — the dump has a recognizable `mysqldump` header and
   at least one `CREATE TABLE` statement. Catches "mysqldump ran but produced
   nothing useful" cases gzip integrity alone wouldn't.
3. **Real restore into a scratch database** (opt-in via `VERIFY_RESTORE_DB=
   some_scratch_db_name`) — the only check that actually proves the dump
   applies cleanly. Off by default because it needs a scratch MySQL database
   and takes meaningfully longer; turn it on for at least the automated
   `backup:cleanup` run so retention decisions are based on a real restore
   test, not just structural checks.

`cleanup-backups.sh` re-verifies the *newest* backup in a tier before
deleting anything else in that tier — if the newest one fails verification,
nothing in that tier is deleted, even backups past the retention count. The
goal: never purge down to zero confirmed-valid backups in a tier.

## Restore procedure

```bash
npm run backup:restore -- backups/daily/vovacation-daily-20260101T020000Z.sql.gz
```

This is destructive — it overwrites every table in the target database.
`restore-database.sh` requires typing the database name to confirm (or
passing `--force` for scripted/CI use), and re-runs `verify-backup.sh`
before touching anything.

After restoring:

1. Run `npx prisma migrate deploy` to catch the database up to any schema
   migrations newer than the backup.
2. Smoke-test the app against the restored database before directing
   production traffic at it.

## What isn't covered here

- **Redis**: rate-limit counters and the email retry queue (see
  `src/lib/redis.ts`, `src/lib/email/queue.ts`) are the only things Redis
  holds — both are safe to lose (rate limits reset, queued emails would need
  re-triggering) and neither is a backup target. See `DisasterRecovery.md`.
- **Cloudinary**: property/room/avatar images live on Cloudinary's own
  infrastructure, outside this app's backup scope — see
  `DisasterRecovery.md`'s Cloudinary section for what that actually means in
  practice.
- **Stripe**: payment/customer records are Stripe's system of record, not
  duplicated here — see `DisasterRecovery.md`'s webhook-replay section for
  how to reconcile local state after an outage.
