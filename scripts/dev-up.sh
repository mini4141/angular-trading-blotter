#!/usr/bin/env bash
# Builds the four apps and starts the local stack: MongoDB, Redis, gateway, simulator (10,000 ticks/s) and nginx
# serving the shell (/) and the order-ticket remote (/order-ticket/) on http://localhost:8080.
. "$(dirname "$0")/lib.sh"
[ -d node_modules ] || pnpm install --frozen-lockfile
[ "${SKIP_BUILD:-}" = 1 ] || build_all
"${COMPOSE[@]}" up -d --build --wait
wait_http "$GATEWAY_URL/healthz" 120
scripts/seed.sh
log "blotter: $BASE_URL   gateway: $GATEWAY_URL   simulator stats: http://localhost:8081/stats"
