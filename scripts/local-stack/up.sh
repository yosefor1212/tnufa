#!/usr/bin/env bash
# A local stand-in for a Supabase project: Postgres (the test cluster) + PostgREST + Supabase Auth,
# behind one URL (http://localhost:54321), with all migrations applied to a fresh database.
# For running the full e2e suite before migrations reach the hosted project. Never deployed.
# Usage: bash scripts/local-stack/up.sh   (prints the env to use)   ·   bash scripts/local-stack/down.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DIR="$PWD/.local-stack"
PG=54329; DB=tnufa_e2e
SECRET="local-stack-jwt-secret-not-for-production-0123456789"
mkdir -p "$DIR"
if [ ! -x "$DIR/postgrest" ]; then
  curl -sL "https://github.com/PostgREST/postgrest/releases/download/v12.2.3/postgrest-v12.2.3-linux-static-x64.tar.xz" | tar xJ -C "$DIR"
fi
if [ ! -x "$DIR/auth/auth" ]; then
  mkdir -p "$DIR/auth"
  curl -sL "https://github.com/supabase/auth/releases/download/v2.177.0/auth-v2.177.0-x86.tar.gz" | tar xz -C "$DIR/auth"
fi
bash scripts/local-stack/down.sh >/dev/null 2>&1 || true
bash scripts/ensure-test-db.sh
PSQL="psql -h localhost -p $PG -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -d postgres -c "drop database if exists $DB with (force)" -c "create database $DB"
$PSQL -d $DB -f scripts/local-stack/bootstrap.sql

export GOTRUE_DB_DRIVER=postgres DATABASE_URL="postgres://postgres@localhost:$PG/$DB?search_path=auth"
export GOTRUE_JWT_SECRET="$SECRET" GOTRUE_JWT_EXP=3600 GOTRUE_JWT_AUD=authenticated
export GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated GOTRUE_JWT_ADMIN_ROLES=service_role
export GOTRUE_SITE_URL="http://localhost:${E2E_PORT:-3100}" API_EXTERNAL_URL="http://localhost:54321/auth/v1"
export GOTRUE_URI_ALLOW_LIST="http://localhost:*/**" GOTRUE_MAILER_AUTOCONFIRM=true GOTRUE_DISABLE_SIGNUP=false
export GOTRUE_API_HOST=127.0.0.1 PORT=54332 GOTRUE_EXTERNAL_EMAIL_ENABLED=true GOTRUE_LOG_LEVEL=warn
(cd "$DIR/auth" && ./auth migrate >/dev/null)
$PSQL -d $DB -f scripts/local-stack/after-auth.sql
# MIGRATIONS_UNTIL=20261215000012 stops there: checks that new code still works before its migration runs.
for f in supabase/migrations/*.sql; do
  n=$(basename "$f"); if [ -n "${MIGRATIONS_UNTIL:-}" ] && [[ "${n:0:14}" > "$MIGRATIONS_UNTIL" ]]; then continue; fi
  $PSQL -d $DB -f "$f" >/dev/null
done
$PSQL -d $DB -f scripts/local-stack/after-auth.sql

cd "$DIR/auth"
setsid ./auth serve < /dev/null > "$DIR/auth.log" 2>&1 &
echo $! > "$DIR/auth.pid"
cd - > /dev/null
cat > "$DIR/postgrest.conf" <<CONF
db-uri = "postgres://authenticator:local-authenticator@localhost:$PG/$DB"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "$SECRET"
server-host = "127.0.0.1"
server-port = 54331
CONF
setsid "$DIR/postgrest" "$DIR/postgrest.conf" < /dev/null > "$DIR/postgrest.log" 2>&1 &
echo $! > "$DIR/postgrest.pid"
setsid node scripts/local-stack/proxy.mjs < /dev/null > "$DIR/proxy.log" 2>&1 &
echo $! > "$DIR/proxy.pid"
for _ in $(seq 1 40); do
  curl -sf http://localhost:54321/auth/v1/health >/dev/null && curl -sf http://localhost:54321/rest/v1/ >/dev/null && break
  sleep 0.5
done
node scripts/local-stack/keys.mjs "$SECRET" > "$DIR/keys.env"
echo "Local stack up: http://localhost:54321 (keys in $DIR/keys.env)"
