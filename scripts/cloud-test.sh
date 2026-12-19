#!/usr/bin/env bash
# Phase 2 tests and proof against the deployed stack: Playwright, a shortened performance run, screenshots,
# the WebSocket rate and gateway logs from Log Analytics.
. "$(dirname "$0")/lib.sh"
. scripts/azure-env.sh
set -a; . .local/cloud.env; set +a
OUT=proof/phase2-cloud; mkdir -p "$OUT/logs" "$OUT/tests" "$OUT/screenshots"
RC=0
log "playwright against $BASE_URL"
REPORT_DIR="$(cygpath -m "$ROOT/$OUT/tests" 2>/dev/null || echo "$ROOT/$OUT/tests")" npx playwright test -c e2e/playwright.config.ts 2>&1 | sed -E 's/\x1b\[[0-9;]*[A-Za-z]//g' | tee "$OUT/tests/playwright.txt" || RC=1
log "shortened performance run (${CLOUD_PERF_SECONDS:-120} s)"
PERF_SECONDS=${CLOUD_PERF_SECONDS:-120} OUT_DIR=.local/cloud-perf node tools/perf/run.mjs | tee .local/cloud-perf-run.txt || RC=1
{ cat .local/cloud-perf/perf-trace.txt; echo; cat .local/cloud-perf/heap.txt; } | redact > "$OUT/logs/cloud-perf.txt"
node tools/proof/shots.mjs cloud "$OUT/screenshots" || RC=1
{ echo "Gateway /stats from the PC @ $(date -u +%FT%TZ)"; curl -fsS "$GATEWAY_URL/stats"; echo; } > "$OUT/logs/ws-rate.txt"
log "Log Analytics: gateway and simulator rate lines"
WS=$(out law_customer_id)
Q='ContainerAppConsoleLogs_CL | where ContainerAppName_s in ("gateway","simulator") and (Log_s has "tick-rate" or Log_s has "sim-rate" or Log_s has "order accepted" or Log_s has "seed") | project TimeGenerated, ContainerAppName_s, Log_s | order by TimeGenerated desc | take 40'
for _ in $(seq 20); do
  R=$(az rest --method post --url "https://api.loganalytics.io/v1/workspaces/$WS/query" --resource https://api.loganalytics.io \
       --body "$(node -e "process.stdout.write(JSON.stringify({query: process.argv[1]}))" "$Q")" 2>/dev/null || true)
  echo "$R" | grep -q '"rows": \[\]' || [ -z "$R" ] || break
  sleep 30
done
echo "$R" | node -e "const r=JSON.parse(require('fs').readFileSync(0));const t=r.tables[0];console.log('Log Analytics ContainerAppConsoleLogs_CL (latest 40)');for(const row of t.rows)console.log(row.join('  '))" 2>/dev/null | redact > "$OUT/logs/law-gateway.txt" || true
exit $RC
