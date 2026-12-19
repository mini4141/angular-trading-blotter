# Proof index

Each artifact on one line, with what it proves. Phase 1 runs on the PC (Docker Compose + nginx serving the production builds); Phase 2 on Azure; Phase 3 shows the teardown.

## Phase 1: local

| Artifact | Proves |
|---|---|
| `phase1-local/screenshots/01-blotter.png` | The Angular shell: 50,000 rows, live counters (about 10,000 ticks/s), deferred rate chart, orders panel |
| `phase1-local/screenshots/02-ticks.png` | Real-time grid: cell flashes, up/down price markers, depth bars, update timestamps |
| `phase1-local/screenshots/03-order-ticket.png` | Federated order ticket opened from a row, order NEW then FILLED over `/ws/orders`, shown in the shell's orders panel |
| `phase1-local/screenshots/04-nx-graph.png` | Nx monorepo: shell, orderTicket remote, gateway, simulator, shared-ui, data-access libs, models |
| `phase1-local/screenshots/05-storybook.png` | Shared UI library in Storybook, interaction test (Toasts/Stack) passed in the Interactions panel |
| `phase1-local/screenshots/06-ci.png` | GitHub Actions run green: Nx affected lint/test/build, Storybook tests, stack, Playwright, perf, Lighthouse |
| `phase1-local/tests/summary.txt` | `scripts/test-all.sh`: all 8 layers PASS |
| `phase1-local/tests/jest-*.xml` | Jest JUnit reports: gateway (conflator, orders), Signal Stores, price cell, blotter grid (TestBed), order ticket (TestBed) |
| `phase1-local/tests/marble.txt` | RxJS marble test of the batching pipeline (`bufferTime`, `filter`, `scan`) |
| `phase1-local/tests/storybook-interactions.txt` | Storybook test runner: 12 stories, play functions pass |
| `phase1-local/tests/playwright-report/`, `playwright-junit.xml`, `playwright.txt` | End-to-end: 50,000 rows and streaming prices, issuer filter with live updates, order round trip through the remote |
| `phase1-local/tests/lighthouse/`, `lighthouse.txt` | Lighthouse CI on the shell: performance 0.74, accessibility 0.95, best practices 1.0 (assertions pass) |
| `phase1-local/logs/perf-trace.txt` | Headline: at 10,000 ticks/s, main-thread busy time per frame p95 7.83 ms (budget 16), 0 long tasks, 0 dropped rAF frames |
| `phase1-local/logs/heap.txt` | Heap after GC 42.62 MB at 0 and after 300 s: growth 0.02 % (budget 10 %); both snapshot sizes |
| `phase1-local/logs/perf-summary.json`, `perf-run.txt` | Raw numbers of the same run, heap samples every 30 s |
| `phase1-local/logs/ws-rate.txt` | Gateway receives about 10,000 ticks/s from Redis and sends 20 delta frames/s; simulator rate; client counter |
| `phase1-local/logs/nx-lint.txt` | Lint with module boundaries (tags type/scope) and the no-bare-subscribe rule on all 9 projects |
| `phase1-local/logs/nx-graph.txt`, `nx-graph.json` | Project graph with tags and dependencies |
| `phase1-local/logs/gateway.log` | Structured JSON logs of the gateway (seed, tick rate, connections, orders) |
| `phase1-local/logs/ci-run.txt` | `gh run view` of the green CI run |

## Phase 2: Azure (southeastasia)

| Artifact | Proves |
|---|---|
| `phase2-cloud/screenshots/01-cloud-blotter.png` | The shell on the Azure static website, 50,000 rows from Cosmos DB, live ticks from the Container Apps gateway |
| `phase2-cloud/screenshots/02-cloud-order-ticket.png` | Federated order ticket loaded from `/order-ticket/` on the static site; order stored in Cosmos DB, NEW then FILLED over `/ws/orders` |
| `phase2-cloud/tests/playwright-report/`, `playwright-junit.xml`, `playwright.txt` | The same 3 end-to-end tests pass against the cloud URLs |
| `phase2-cloud/logs/cloud-perf.txt` | Shortened performance run on Azure: p95 busy time 6.82 ms, 0 long tasks, heap -0.26 % over 120 s |
| `phase2-cloud/logs/law-gateway.txt` | Log Analytics (`ContainerAppConsoleLogs_CL`): simulator 10,000 ticks/s, gateway in/out rates with a connected client, order accepted |
| `phase2-cloud/logs/ws-rate.txt` | Gateway `/stats` read from the PC over HTTPS |
| `phase2-cloud/resources.txt` | Deployed resources and types; Cosmos DB serverless with VNet filter (1 rule, 0 IP rules); Container Apps images, sizes and ingress (Redis internal TCP, gateway external) |

## Phase 3: destroy

| Artifact | Proves |
|---|---|
| `phase3-destroy/verify-destroyed.txt` | No resource group, Cosmos DB account, ACR, storage account, Container Apps environment or apps, VNet, Log Analytics workspace or managed-environment group left |
| `phase3-destroy/destroy.log` | `scripts/destroy.sh` output: apps removed first, ACR and `$web` emptied, `terraform destroy` |
