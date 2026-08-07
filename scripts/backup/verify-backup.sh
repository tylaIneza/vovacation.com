#!/usr/bin/env bash
#
# Verifies a backup file is intact and restorable — three levels, each
# only run if the previous one passes:
#   1. gzip integrity (catches truncated/corrupted downloads or disk writes)
#   2. structural sanity (looks like an actual mysqldump, not an empty or
#      error-page file — catches "mysqldump silently produced nothing
#      useful" cases that gzip integrity alone wouldn't)
#   3. optional real restore into a scratch database (the only check that
#      actually proves the dump applies cleanly) — only runs if
#      VERIFY_RESTORE_DB is set, since it needs a scratch MySQL database to
#      restore into and takes meaningfully longer than 1-2.
#
# Usage: ./verify-backup.sh <path-to-backup.sql.gz>
# Exit code 0 = verified, non-zero = failed (caller decides what to do —
# backup-database.sh deletes the file, cleanup-backups.sh keeps it around
# and refuses to purge older backups until a valid one exists).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
source ./_lib.sh

FILE="${1:?Usage: verify-backup.sh <path-to-backup.sql.gz>}"

if [[ ! -f "$FILE" ]]; then
  echo "Error: $FILE does not exist" >&2
  exit 1
fi

log "Verifying $FILE"

# 1. gzip integrity
if ! gzip -t "$FILE" 2>/dev/null; then
  log "FAIL: $FILE is not a valid gzip file"
  exit 1
fi
log "  gzip integrity: OK"

# 2. structural sanity — a real mysqldump starts with a recognizable
# header and contains at least one CREATE TABLE; an empty or truncated
# dump (e.g. mysqldump failed partway and gzip still wrote something) has
# neither.
HEADER_OK=$(gunzip -c "$FILE" | head -c 4096 | grep -c "MySQL dump" || true)
TABLE_COUNT=$(gunzip -c "$FILE" | grep -c "^CREATE TABLE" || true)

if [[ "$HEADER_OK" -eq 0 ]]; then
  log "FAIL: $FILE doesn't look like a mysqldump (missing header)"
  exit 1
fi
if [[ "$TABLE_COUNT" -eq 0 ]]; then
  log "FAIL: $FILE contains no CREATE TABLE statements"
  exit 1
fi
log "  structural sanity: OK ($TABLE_COUNT tables)"

# 3. optional real restore, into a scratch database
if [[ -n "${VERIFY_RESTORE_DB:-}" ]]; then
  parse_database_url
  log "  restoring into scratch database '$VERIFY_RESTORE_DB' for a real integrity check..."

  MYSQL_PWD="$DB_PASSWORD" mysql $(mysql_common_args) -e "DROP DATABASE IF EXISTS \`$VERIFY_RESTORE_DB\`; CREATE DATABASE \`$VERIFY_RESTORE_DB\` CHARACTER SET utf8mb4;"
  if ! gunzip -c "$FILE" | MYSQL_PWD="$DB_PASSWORD" mysql $(mysql_common_args) "$VERIFY_RESTORE_DB"; then
    log "FAIL: restore into scratch database failed"
    MYSQL_PWD="$DB_PASSWORD" mysql $(mysql_common_args) -e "DROP DATABASE IF EXISTS \`$VERIFY_RESTORE_DB\`;" || true
    exit 1
  fi

  RESTORED_TABLES=$(MYSQL_PWD="$DB_PASSWORD" mysql $(mysql_common_args) -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$VERIFY_RESTORE_DB';")
  MYSQL_PWD="$DB_PASSWORD" mysql $(mysql_common_args) -e "DROP DATABASE IF EXISTS \`$VERIFY_RESTORE_DB\`;"

  if [[ "$RESTORED_TABLES" -lt "$TABLE_COUNT" ]]; then
    log "FAIL: restore only produced $RESTORED_TABLES of $TABLE_COUNT expected tables"
    exit 1
  fi
  log "  scratch restore: OK ($RESTORED_TABLES tables)"
else
  log "  (skipping real restore check — set VERIFY_RESTORE_DB to a scratch database name to enable it)"
fi

log "Verification passed: $FILE"
