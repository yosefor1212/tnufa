#!/usr/bin/env bash
# Starts a disposable local Postgres for `npm run test:db` (port 54329) if none is running.
# Uses the Postgres binaries installed on the machine (/usr/lib/postgresql/<ver>/bin).
set -euo pipefail
PORT="${TEST_DB_PORT:-54329}"
DATA="${TEST_DB_DATA:-/var/tmp/tnufa-test-pg}"
if pg_isready -h localhost -p "$PORT" -q 2>/dev/null; then exit 0; fi
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
if [ -z "$BIN" ]; then echo "Postgres not installed; set TEST_DATABASE_URL to a disposable database" >&2; exit 1; fi
RUN=""
if [ "$(id -u)" = "0" ]; then
  id postgres >/dev/null 2>&1 || useradd -m postgres
  mkdir -p "$DATA" && chown postgres "$DATA"
  RUN="su postgres -c"
else
  mkdir -p "$DATA"
  RUN="bash -c"
fi
[ -f "$DATA/PG_VERSION" ] || $RUN "$BIN/initdb -D $DATA -U postgres -A trust" >/dev/null
$RUN "$BIN/pg_ctl -D $DATA -o '-p $PORT -k /tmp' -l $DATA/log start" >/dev/null
for _ in $(seq 1 20); do pg_isready -h localhost -p "$PORT" -q && exit 0; sleep 0.5; done
echo "Postgres did not start" >&2; exit 1
