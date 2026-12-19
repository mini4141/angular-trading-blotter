#!/usr/bin/env bash
# Loads the 50,000 instrument rows into MongoDB (idempotent: inserts only missing rows). The gateway also seeds on start.
. "$(dirname "$0")/lib.sh"
log "seed via $GATEWAY_URL/admin/seed"
curl -fsS --max-time 600 -X POST "$GATEWAY_URL/admin/seed"; echo
