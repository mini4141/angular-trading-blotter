#!/usr/bin/env bash
# Runs every local test layer and writes the reports into the phase's proof folder. Exits non-zero on any failure.
#   lint (module boundaries + no bare subscribe) -> Jest per project (JUnit) incl. marble -> Storybook interaction tests
#   -> stack up -> Playwright e2e -> performance (trace + heap, PERF_SECONDS, default 300) -> Lighthouse CI
. "$(dirname "$0")/lib.sh"
OUT=${PROOF_DIR:-proof/phase1-local}
T="$OUT/tests"; L="$OUT/logs"
mkdir -p "$T" "$L"
RESULTS=()
layer() { # layer <name> <command...>
  local name=$1; shift
  log "=== $name"
  if "$@"; then RESULTS+=("PASS  $name"); else RESULTS+=("FAIL  $name"); fi
}
strip() { sed -E 's/\x1b\[[0-9;]*[A-Za-z]//g'; }

lint() { npx nx run-many -t lint --output-style=static 2>&1 | strip | tee "$L/nx-lint.txt"; return "${PIPESTATUS[0]}"; }
jest_all() {
  local rc=0 p
  for p in models shared-ui data-access-ticks data-access-orders shell orderTicket gateway; do
    [ -f "$(npx nx show project "$p" --json | node -e "process.stdout.write(JSON.parse(require('fs').readFileSync(0)).root)")/jest.config.ts" ] || continue
    JEST_JUNIT_OUTPUT_DIR="$T" JEST_JUNIT_OUTPUT_NAME="jest-$p.xml" \
      npx nx test "$p" --skip-nx-cache --output-style=static --reporters=default --reporters=jest-junit 2>&1 | strip | tail -8 || rc=1
  done
  return $rc
}
marble() { npx jest -c libs/data-access/ticks/jest.config.ts tick-pipeline --verbose 2>&1 | strip | tee "$T/marble.txt"; return "${PIPESTATUS[0]}"; }
storybook() { npx nx run shared-ui:test-storybook --skip-nx-cache --output-style=static 2>&1 | strip | tee "$T/storybook-interactions.txt"; return "${PIPESTATUS[0]}"; }
stack() { scripts/dev-up.sh; }
e2e() { REPORT_DIR="$(cygpath -m "$ROOT/$T" 2>/dev/null || echo "$ROOT/$T")" npx playwright test -c e2e/playwright.config.ts 2>&1 | strip | tee "$T/playwright.txt"; return "${PIPESTATUS[0]}"; }
perf() { OUT_DIR="$L" node tools/perf/run.mjs 2>&1 | tee "$L/perf-run.txt"; return "${PIPESTATUS[0]}"; }
lighthouse() {
  CHROME_PATH=$(node -e "process.stdout.write(require('playwright').chromium.executablePath())") \
    npx lhci autorun --config=tools/lighthouse/lighthouserc.json 2>&1 | strip | tee "$T/lighthouse.txt"
  local rc=${PIPESTATUS[0]}
  rm -rf "$T/lighthouse" && mkdir -p "$T/lighthouse" && cp dist/lighthouse-report/* "$T/lighthouse/" 2>/dev/null || true
  return "$rc"
}

layer lint lint
layer "jest (unit, TestBed, Signal Store)" jest_all
layer "rxjs marble" marble
layer "storybook interaction tests" storybook
layer "stack up" stack
layer "playwright e2e" e2e
layer "performance (trace + heap)" perf
layer "lighthouse ci" lighthouse

{ echo "test-all @ $(date -u +%FT%TZ)"; printf '%s\n' "${RESULTS[@]}"; } | tee "$T/summary.txt"
! printf '%s\n' "${RESULTS[@]}" | grep -q '^FAIL'
