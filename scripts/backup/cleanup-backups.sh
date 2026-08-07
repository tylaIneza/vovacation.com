#!/usr/bin/env bash
#
# Enforces the retention policy documented in docs/BackupRecovery.md:
#   daily:   keep the newest 7
#   weekly:  keep the newest 4
#   monthly: keep the newest 12
#
# Before deleting anything in a tier, the newest backup in that tier is
# re-verified (see verify-backup.sh) — if it fails, nothing in that tier is
# deleted, even the ones past the retention count. The goal is to never
# purge down to a state with zero confirmed-valid backups in a tier, which
# a policy that deletes strictly by age/count without this check could do
# if the most recent backup happened to be silently corrupt.
#
# Usage: ./cleanup-backups.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
source ./_lib.sh

BACKUP_DIR="${BACKUP_DIR:-./backups}"
DAILY_KEEP="${DAILY_KEEP:-7}"
WEEKLY_KEEP="${WEEKLY_KEEP:-4}"
MONTHLY_KEEP="${MONTHLY_KEEP:-12}"

cleanup_tier() {
  local tier="$1"
  local keep="$2"
  local dir="$BACKUP_DIR/$tier"

  if [[ ! -d "$dir" ]]; then
    log "No $tier backups directory yet ($dir) — skipping"
    return
  fi

  # Newest first. Filenames are our own generated
  # vovacation-<tier>-<timestamp>.sql.gz — no spaces/globs to worry about,
  # so a plain `ls -t` is safe here without find's null-separated handling.
  local files=()
  # shellcheck disable=SC2012
  while IFS= read -r f; do files+=("$dir/$f"); done < <(ls -t "$dir" 2>/dev/null | grep "\.sql\.gz$" || true)

  local count=${#files[@]}
  if [[ "$count" -eq 0 ]]; then
    log "No $tier backups found — skipping"
    return
  fi

  local newest="${files[0]}"
  log "Verifying newest $tier backup before considering any deletions: $newest"
  if ! ./verify-backup.sh "$newest"; then
    log "REFUSING to delete any $tier backups — the newest one failed verification. Investigate before running cleanup again."
    return
  fi

  if [[ "$count" -le "$keep" ]]; then
    log "$tier: $count backup(s), keeping all (retention is $keep)"
    return
  fi

  log "$tier: $count backup(s), retention is $keep — removing $((count - keep)) oldest"
  for ((i = keep; i < count; i++)); do
    log "  deleting ${files[$i]}"
    rm -f "${files[$i]}"
  done
}

cleanup_tier "daily" "$DAILY_KEEP"
cleanup_tier "weekly" "$WEEKLY_KEEP"
cleanup_tier "monthly" "$MONTHLY_KEEP"

log "Cleanup complete."
