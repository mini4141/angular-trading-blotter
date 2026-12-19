#!/usr/bin/env bash
# Shared helpers: run from the repo root, strict mode, compose project, logging.
# shellcheck disable=SC2034  # variables are used by the scripts that source this file
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
export MSYS_NO_PATHCONV=1 NX_NO_CLOUD=true NX_DAEMON=false STORYBOOK_DISABLE_TELEMETRY=1
COMPOSE=(docker compose -p atb -f docker-compose.yml)
GATEWAY_URL=${GATEWAY_URL:-http://localhost:3000}
BASE_URL=${BASE_URL:-http://localhost:8080}
log() { printf '%s %s\n' "$(date -u +%H:%M:%S)" "$*" >&2; }
wait_http() { # wait_http <url> <seconds>
  for _ in $(seq "$2"); do curl -fsS --max-time 3 "$1" >/dev/null 2>&1 && return 0; sleep 1; done
  log "timeout waiting for $1"; return 1
}
build_all() { npx nx run-many -t build -p gateway simulator shell orderTicket --configuration=production --output-style=static; }
