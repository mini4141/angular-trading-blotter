#!/usr/bin/env bash
# Captures the proof for a phase: capture-proof.sh phase1 | phase2. Tests and perf logs come from test-all.sh;
# this adds the screenshots, the WebSocket rate log, the Nx graph and the CI run.
. "$(dirname "$0")/lib.sh"
PHASE=${1:?usage: capture-proof.sh phase1|phase2}
redact() { sed -E "s/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/<redacted-id>/g"; }

ws_rate() { # ws_rate <gateway logs command...>
  {
    echo "WebSocket feed rate @ $(date -u +%FT%TZ)"
    echo "--- gateway /stats (in = ticks from Redis, out = ticks sent after 50 ms conflation)"
    curl -fsS "$GATEWAY_URL/stats"; echo
    echo "--- gateway tick-rate log lines (every 5 s)"
    "$@" | grep -E '"tick-rate"|client connected' | tail -24
  } | redact
}

case "$PHASE" in
  phase1)
    OUT=proof/phase1-local; mkdir -p "$OUT/screenshots" "$OUT/logs"
    npx nx graph --file=dist/graph/index.html >/dev/null
    npx nx graph --file="$OUT/logs/nx-graph.json" >/dev/null
    node -e "const g=require('./$OUT/logs/nx-graph.json').graph;const lines=Object.keys(g.nodes).sort().map(n=>n.padEnd(20)+' ['+g.nodes[n].data.tags.join(', ')+'] -> '+((g.dependencies[n]||[]).map(d=>d.target).filter(t=>g.nodes[t]).join(', ')||'-'));console.log('Nx project graph ('+lines.length+' projects): project [tags] -> dependencies\n'+lines.join('\n'))" > "$OUT/logs/nx-graph.txt"
    if gh run list -L 1 --json databaseId >/dev/null 2>&1; then
      mkdir -p dist/ci
      RUN=$(gh run list -L 1 -b main --json databaseId -q '.[0].databaseId')
      gh run view "$RUN" > "$OUT/logs/ci-run.txt" 2>&1 || true
      gh run view "$RUN" --json displayTitle,conclusion,headSha,jobs,url,createdAt > dist/ci/run.json
      node tools/proof/ci-page.mjs dist/ci/run.json dist/ci/ci.html
    fi
    ws_rate "${COMPOSE[@]}" logs gateway --no-log-prefix > "$OUT/logs/ws-rate.txt"
    "${COMPOSE[@]}" logs simulator --no-log-prefix | grep sim-rate | tail -6 >> "$OUT/logs/ws-rate.txt"
    "${COMPOSE[@]}" logs gateway --no-log-prefix | tail -200 | redact > "$OUT/logs/gateway.log"
    node tools/proof/shots.mjs local "$OUT/screenshots"
    ;;
  phase2)
    OUT=proof/phase2-cloud; mkdir -p "$OUT/screenshots" "$OUT/logs"
    . scripts/azure-env.sh
    node tools/proof/shots.mjs cloud "$OUT/screenshots"
    ;;
  *) echo "unknown phase $PHASE" >&2; exit 1 ;;
esac
log "proof captured in $OUT"
