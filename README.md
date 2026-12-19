# Angular Trading Blotter

[![CI](https://github.com/mini4141/angular-trading-blotter/actions/workflows/ci.yml/badge.svg)](https://github.com/mini4141/angular-trading-blotter/actions/workflows/ci.yml)

A real-time trading blotter in an Nx monorepo. An Angular 19 shell (zoneless, Signals, OnPush) streams quotes over WebSockets, batches them with RxJS into an NgRx Signal Store and renders 50,000 rows (2,000 instruments on 25 venues) in a virtualised AG Grid with price flashes and a depth bar. The order ticket is a separate Nx app loaded through Module Federation. A NestJS 11 gateway fans out ticks from Redis and stores orders in MongoDB. Every UI primitive comes from a shared library documented in Storybook.

**Headline:** at 10,000 ticks per second the 95th percentile main-thread time per frame is 7.8 ms locally and 6.8 ms on Azure (budget 16 ms), with no long tasks, and the heap grows 0.02 % over five minutes (budget 10 %). See `proof/phase1-local/logs/perf-trace.txt`, `heap.txt` and `proof/phase2-cloud/logs/cloud-perf.txt`.

## Architecture

```mermaid
flowchart LR
  SIM[tick simulator<br/>10,000 ticks/s] -->|publish ticks| R[(Redis<br/>pub/sub + last:isin)]
  R -->|subscribe| GW[NestJS gateway<br/>50 ms conflation]
  GW -->|/ws/ticks delta frames| SH[Angular shell]
  SH --> ST[Signal Store] --> GR[AG Grid blotter<br/>viewport-aware updates]
  SH -->|Module Federation| OT[order ticket remote]
  OT -->|POST /orders| GW
  GW -->|/ws/orders| SH
  GW --> M[(MongoDB<br/>instruments, orders)]
```

| Path | What |
|---|---|
| `apps/shell` | Angular host: blotter page, grid, orders panel, deferred rate chart |
| `apps/order-ticket` | Angular remote (`orderTicket`): reactive order form, confirmation over the WebSocket |
| `apps/gateway` | NestJS 11: `GET /instruments`, `POST/GET /orders`, `GET /healthz`, `GET /stats`, WebSockets `/ws/ticks` and `/ws/orders` |
| `apps/simulator` | Random-walk quotes to Redis; rate changeable at run time (`sim:rate`) |
| `libs/shared-ui` | Button, price cell, depth bar, panel, toasts, filter input; Storybook with interaction tests |
| `libs/data-access/ticks`, `libs/data-access/orders` | Streams, batching pipeline, Signal Stores, HTTP APIs |
| `libs/models` | Shared types and the deterministic instrument universe |
| `tools/perf` | Chrome trace and heap snapshot test |
| `e2e` | Playwright end-to-end tests |
| `infra` | Terraform (azurerm) for Azure |

More: [docs/change-detection.md](docs/change-detection.md), [docs/DECISIONS.md](docs/DECISIONS.md), [docs/PORTFOLIO.md](docs/PORTFOLIO.md), [proof/README.md](proof/README.md).

## Quickstart (local)

Needs Node 22+, pnpm 12, Docker Desktop.

```bash
pnpm install
scripts/dev-up.sh          # builds, starts Mongo, Redis, gateway, simulator, nginx; seeds 50,000 rows
# open http://localhost:8080
scripts/test-all.sh        # every test layer; reports into proof/phase1-local
scripts/dev-down.sh        # stop (--purge also removes the volume and images)
```

## Deploy and destroy (Azure)

```bash
az login
scripts/deploy.sh          # Terraform (platform, then apps), images to ACR, static site upload, seed
scripts/cloud-test.sh      # Playwright, short perf run, screenshots, Log Analytics query
scripts/destroy.sh         # idempotent
scripts/verify-destroyed.sh
```
