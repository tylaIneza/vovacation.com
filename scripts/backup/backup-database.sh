#!/usr/bin/env bash
#
# Dumps the VOVACATION.COM database, gzip-compressed, into a timestamped
# file under BACKUP_DIR (default ./backups), namespaced by tier
# (daily/weekly/monthly — see cleanup-backups.sh for the retention policy
# that consumes this naming). Run this from cron/a CI scheduled job/an
# orchestrator CronJob with mysqldump on PATH and network access to the DB
# — see docs/BackupRecovery.md for the full strategy and example schedules.
#
# Usage: ./backup-database.sh [daily|weekly|monthly]
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
source ./_lib.sh

TIER="${1:-daily}"
if [[ "$TIER" != "daily" && "$TIER" != "weekly" && "$TIER" != "monthly" ]]; then
  echo "Error: tier must be daily, weekly, or monthly (got: $TIER)" >&2
  exit 1
fi

BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR/$TIER"

parse_database_url

TIMESTAMP="$(date -u +"%Y%m%dT%H%M%SZ")"
OUT_FILE="$BACKUP_DIR/$TIER/vovacation-${TIER}-${TIMESTAMP}.sql.gz"
TMP_FILE="${OUT_FILE}.partial"

log "Starting $TIER backup of database '$DB_NAME' on $DB_HOST:$DB_PORT"

# --single-transaction: a consistent snapshot without locking tables (this
# app uses InnoDB throughout — see schema.prisma) — the site stays fully
# writable during backup. --routines/--triggers/--events: this schema has
# none today, but capturing them costs nothing and avoids a silent gap if
# one is ever added. --set-gtid-purged=OFF avoids a restore-time failure
# on servers where GTID state differs between source and target.
MYSQL_PWD="$DB_PASSWORD" mysqldump \
  $(mysql_common_args) \
  --single-transaction \
  --routines \
  --triggers \
  --events \
  --set-gtid-purged=OFF \
  --default-character-set=utf8mb4 \
  "$DB_NAME" | gzip -9 > "$TMP_FILE"

mv "$TMP_FILE" "$OUT_FILE"

SIZE="$(du -h "$OUT_FILE" | cut -f1)"
log "Backup complete: $OUT_FILE ($SIZE)"

# Fail loudly rather than leaving a silently-corrupt backup on disk —
# see verify-backup.sh for what "valid" checks.
if ! ./verify-backup.sh "$OUT_FILE"; then
  log "ERROR: backup failed verification, removing $OUT_FILE"
  rm -f "$OUT_FILE"
  exit 1
fi

log "Backup verified OK"
