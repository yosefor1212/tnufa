#!/usr/bin/env bash
# Full e2e suite against the local stack: fresh database, two test users, a build pointed at it.
# Usage: bash scripts/local-stack/e2e.sh [playwright args]
set -euo pipefail
cd "$(dirname "$0")/../.."
bash scripts/local-stack/up.sh > /dev/null
set -a; . .local-stack/keys.env; set +a
export NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$ANON_KEY"
export SUPABASE_SECRET_KEY="$SERVICE_KEY"
export CRON_SECRET=local-cron-secret-for-tests
export INBOUND_EMAIL_ENABLED=true INBOUND_EMAIL_DOMAIN=in.local.test INBOUND_EMAIL_SECRET=local-inbound-secret-for-tests
export NEXT_PUBLIC_SITE_URL=http://localhost:3100
export E2E_EMAIL=a@local.test E2E_EMAIL2=b@local.test E2E_PASSWORD=local-pass-123
for who in "$E2E_EMAIL:בודק א" "$E2E_EMAIL2:בודק ב"; do
  curl -sf -o /dev/null http://localhost:54321/auth/v1/signup -H "apikey: $ANON_KEY" -H "content-type: application/json" \
    -d "{\"email\":\"${who%%:*}\",\"password\":\"$E2E_PASSWORD\",\"data\":{\"display_name\":\"${who#*:}\"}}"
done
if [ "${SKIP_BUILD:-}" != "1" ]; then npm run build > .local-stack/build.log 2>&1 || { tail -30 .local-stack/build.log; exit 1; }; fi
npx playwright test --trace off "$@"
