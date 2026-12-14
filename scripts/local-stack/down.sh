#!/usr/bin/env bash
# Stops the local stack started by up.sh (Postgres itself keeps running for test:db).
cd "$(dirname "$0")/../../.local-stack" 2>/dev/null || exit 0
for p in auth postgrest proxy; do [ -f $p.pid ] && kill "$(cat $p.pid)" 2>/dev/null; rm -f $p.pid; done
exit 0
