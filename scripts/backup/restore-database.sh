#!/usr/bin/env bash
#
# Restores a backup produced by backup-database.sh. Destructive — this
# overwrites every table in the target database with the backup's
# contents. Requires --force (or an interactive "yes" confirmation) so a
# mistyped cron invocation can't nuke a database unattended.
#
# Usage: ./restore-database.sh <path-to-backup.sql.gz> [--force]
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
source ./_lib.sh

FILE="${1:?Usage: restore-database.sh <path-to-backup.sql.gz> [--force]}"
FORCE="${2:-}"

if [[ ! -f "$FILE" ]]; then
  echo "Error: $FILE does not exist" >&2
  exit 1
fi

parse_database_url

log "About to restore $FILE into database '$DB_NAME' on $DB_HOST:$DB_PORT"
log "This OVERWRITES every table currently in that database."

if [[ "$FORCE" != "--force" ]]; then
  read -r -p "Type the database name ($DB_NAME) to confirm: " CONFIRM
  if [[ "$CONFIRM" != "$DB_NAME" ]]; then
    log "Confirmation did not match — aborting, nothing was changed."
    exit 1
  fi
fi

log "Verifying backup before restoring (see verify-backup.sh)..."
if ! ./verify-backup.sh "$FILE"; then
  log "ERROR: backup failed verification — refusing to restore a file that isn't confirmed intact."
  exit 1
fi

log "Restoring..."
gunzip -c "$FILE" | MYSQL_PWD="$DB_PASSWORD" mysql $(mysql_common_args) "$DB_NAME"

log "Restore complete. Recommended next steps (see docs/BackupRecovery.md):"
log "  1. Run 'npx prisma migrate deploy' to catch the DB up to any migrations newer than this backup."
log "  2. Smoke-test the app against the restored database before directing production traffic at it."
