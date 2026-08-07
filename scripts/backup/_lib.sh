#!/usr/bin/env bash
# Shared helpers for the backup/restore/verify/cleanup scripts in this
# directory — sourced, never run directly. Requires mysqldump/mysql/gzip
# on PATH; none of these are bundled into the app's own Docker image (see
# Dockerfile — the runtime image is standalone Next.js output only), by
# design: these scripts are meant to run from a separate operational
# context (a backup host, a CI job, a Kubernetes CronJob using a
# mysql-client base image), not from inside the app container.
set -euo pipefail

# DATABASE_URL matches this project's own connection-string format (see
# prisma/schema.prisma's datasource and src/lib/prisma.ts's fallback):
#   mysql://user:password@host:port/database
# Parsed with pure bash/sed rather than a URL-parsing dependency — this is
# the one and only format this project ever uses it in. DB_HOST/DB_PORT/
# DB_USER/DB_PASSWORD/DB_NAME can be set directly instead (they take
# precedence over parsing DATABASE_URL) for setups that don't want the
# password sitting in DATABASE_URL, e.g. a separate read-replica backup
# user.
parse_database_url() {
  if [[ -z "${DATABASE_URL:-}" && -z "${DB_HOST:-}" ]]; then
    echo "Error: set DATABASE_URL or DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME" >&2
    exit 1
  fi

  if [[ -n "${DATABASE_URL:-}" ]]; then
    local url="$DATABASE_URL"
    local creds_and_rest="${url#mysql://}"
    local userpass="${creds_and_rest%%@*}"
    local hostpart="${creds_and_rest#*@}"

    DB_USER="${DB_USER:-${userpass%%:*}}"
    DB_PASSWORD="${DB_PASSWORD:-${userpass#*:}}"
    DB_HOST="${DB_HOST:-$(echo "$hostpart" | sed -E 's#^([^:/]+).*#\1#')}"
    DB_PORT="${DB_PORT:-$(echo "$hostpart" | sed -nE 's#^[^:/]+:([0-9]+).*#\1#p')}"
    DB_PORT="${DB_PORT:-3306}"
    DB_NAME="${DB_NAME:-$(echo "$hostpart" | sed -E 's#^[^/]+/([^?]+).*#\1#')}"
  fi

  : "${DB_HOST:?DB_HOST could not be determined}"
  : "${DB_USER:?DB_USER could not be determined}"
  : "${DB_NAME:?DB_NAME could not be determined}"
  DB_PORT="${DB_PORT:-3306}"

  export DB_HOST DB_PORT DB_USER DB_PASSWORD DB_NAME
}

mysql_common_args() {
  echo "-h${DB_HOST} -P${DB_PORT} -u${DB_USER}"
}

log() {
  echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] $*"
}
