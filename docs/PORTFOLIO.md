# Angular Trading Blotter: 50,000 live rows at 10,000 ticks per second

## The problem

Trading screens must stay smooth while prices change thousands of times a second. The usual failure is not the network but the browser: every price change that reaches the grid costs main-thread time, and a frame that takes longer than 16 ms is a visible stutter at the moment a trader needs to act. Memory that grows a little per update turns into a slow tab by the afternoon.

This project is a blotter for a fixed-income and ETF desk that has to prove one behaviour: **with 10,000 ticks per second over 2,000 instruments (50,000 instrument-venue rows), the 95th percentile frame stays under 16 ms and the heap stays flat for five minutes**, locally and on Azure. Around that, it shows the architecture of a large Angular codebase: an Nx monorepo with module boundaries, a shared UI library in Storybook, a micro-frontend order ticket and a NestJS backend.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    SH[Angular 19 shell<br/>zoneless, Signals, OnPush] --> ST[NgRx Signal Store]
    ST --> GR[AG Grid<br/>viewport-aware delta updates]
    SH -->|Module Federation<br/>loadRemote| OT[order ticket remote]
  end
  SIM[tick simulator<br/>10,000 ticks/s] -->|PUBLISH ticks| R[(Redis<br/>pub/sub, last:isin)]
  R -->|SUBSCRIBE| GW[NestJS 11 gateway<br/>50 ms conflation]
  GW -->|/ws/ticks delta frames| SH
  OT -->|POST /orders| GW
  GW -->|/ws/orders NEW, FILLED| SH
  GW --> M[(MongoDB / Cosmos DB<br/>instruments, orders)]
```

On Azure: the shell and the remote are one static website (storage `$web`, remote under `/order-ticket/`), the gateway, simulator and Redis are Container Apps in a VNet-integrated environment, MongoDB is Cosmos DB for MongoDB (serverless, reachable only from the Container Apps subnet), images come from ACR and logs go to Log Analytics. Everything is Terraform, deployed and destroyed from scripts.

## How the frame budget is met

1. **Server-side conflation.** The gateway keeps only the latest tick per row and sends one delta frame every 50 ms (about 500 rows), not 10,000 messages.
2. **RxJS batching.** `bufferTime(100)`, `filter`, `scan` merge two frames into one UI batch and keep running totals; `switchMap` closes the socket on pause; `retry` with exponential backoff reconnects; `shareReplay` shares the 50,000-row universe. A marble test pins the batching.
3. **Signals, no Zone.js.** The shell is zoneless and every component is OnPush; the Signal Store holds the last batch and counters, not 50,000 prices, so no large immutable copy per update.
4. **Viewport-aware grid updates.** All latest values live in a plain `Map`; only rows AG Grid has rendered (about 40) receive `rowNode.updateData()`, which refreshes and flashes those cells without re-running the 50,000-row client-side model. Rows that change off screen are marked stale and pushed when rendered. The trace drove this: the first version sent every changed row as a transaction and saturated 30 % of frames.

| Version (15 s trace at 10,000 ticks/s) | Busy time per frame p50 / p95 | Long tasks |
|---|---|---|
| `applyTransactionAsync`, every changed row | 6.7 / 16.7 ms | 12 |
| `applyTransaction`, rendered rows only | 2.4 / 16.6 ms | 0 |
| `rowNode.updateData`, rendered rows only (final) | 2.0 / 8.4 ms | 0 |

## Results

| Measure | Local (Docker + nginx) | Azure |
|---|---|---|
| Feed | gateway in 9,998/s, 20 frames/s | gateway in 9,992/s, 20 frames/s |
| Main-thread busy time per frame, p95 (budget 16 ms) | **7.83 ms** | **6.82 ms** |
| Long tasks > 50 ms | 0 | 0 |
| rAF intervals > 25 ms | 0 of 899 | 0 of 899 |
| Heap growth after GC (budget 10 %) | **0.02 %** over 300 s | **-0.26 %** over 120 s |
| Playwright end-to-end | 3/3 | 3/3 |

![Blotter on Azure](../proof/phase2-cloud/screenshots/01-cloud-blotter.png)

![Order ticket round trip on Azure](../proof/phase2-cloud/screenshots/02-cloud-order-ticket.png)

![Grid with flashes and depth bars](../proof/phase1-local/screenshots/02-ticks.png)

![Nx project graph](../proof/phase1-local/screenshots/04-nx-graph.png)

![Storybook interaction test](../proof/phase1-local/screenshots/05-storybook.png)

## Stack and the requirement it shows

| Requirement | Shown by |
|---|---|
| Complex Angular application in a large codebase | Nx workspace: 2 Angular apps, 4 libs, NestJS and Node apps; `apps/shell`, `libs/*` |
| Change detection, OnPush, Zone.js, Signals, standalone, lazy loading, DI | zoneless shell and remote, all standalone OnPush, lazy routes, `@defer (on idle)` chart, `APP_CONFIG` injection; `docs/change-detection.md` |
| Advanced RxJS and subscription management | `batchTicks` (bufferTime, scan), switchMap pause, retry backoff, shareReplay; `rxMethod` owns subscriptions; lint rule against bare `subscribe` in components; marble test |
| Advanced TypeScript and architecture | strict TypeScript, Nx module boundaries by `type:*` and `scope:*` tags (`logs/nx-lint.txt`) |
| Real-time market data UI | WebSocket delta frames, AG Grid cell flash, price direction markers, depth bars |
| Performance optimisation and memory | Chrome trace and heap snapshot test with thresholds (`tools/perf/run.mjs`) |
| Unit and integration tests | Jest: Signal Stores, price cell, blotter grid and order ticket with TestBed, gateway services |
| NgRx / Signal Store, Nx, micro-frontends, Module Federation | `BlotterStore`, `OrdersStore` shared by host and remote; order ticket registered at run time from `mf-manifest.json` |
| Shared UI library and design system | `libs/shared-ui`: button, price cell, depth bar, panel, toasts, filter input; a story and interaction test for each |
| WebSockets, data grids, high-frequency updates | NestJS `ws` gateways with slow-consumer protection, AG Grid Community |
| Node.js, NestJS, MongoDB, Redis, Docker, end-to-end tests | gateway and simulator images, Compose stack, Cosmos DB for MongoDB, Redis pub/sub and `last:<isin>`, Playwright |
| CI and IaC | GitHub Actions with Nx affected targets, Storybook tests, Playwright, perf and Lighthouse; Terraform (azurerm) |

## What was hard

- **The first grid integration missed the budget.** Sending every changed row to AG Grid as a transaction re-ran the client-side row model over 50,000 nodes ten times a second. The trace showed it; the fix was to keep values outside the grid and touch only rendered rows. CI then caught the edge case: a filter re-renders rows without a viewport event, so the rendered set is now re-read every batch.
- **Tooling versions.** Nx 20.8 passed an rspack plugin into a webpack Module Federation build, several webpack and Storybook copies coexisted in the tree, and pnpm 12 wrote a lockfile Nx could not parse. Each is fixed and written down in `docs/DECISIONS.md`.
- **One build for every environment.** The order ticket's location is not compiled in: the shell reads `config.json`, registers the remote with the federation runtime and loads it on the `/ticket` route, so the same artifacts run behind local nginx and on the Azure static website.
- **Private Cosmos DB without a private endpoint.** A service endpoint and a VNet rule on the Container Apps subnet keep the database off the internet; the seed of 50,000 rows runs inside the gateway with server-side retries on serverless RUs.

## Cloud cost

The Azure stack was alive for 44 minutes, 03:42Z to 04:27Z, about 25 of them waiting for the Container Apps environment to delete (`PROGRESS.md`): three consumption Container Apps (1.25 vCPU in total), serverless Cosmos DB (one 50,000-document seed plus reads), ACR Basic, a storage static website and Log Analytics ingestion of a few MB. Estimated cost: **about USD 0.25**. Everything was destroyed and verified (`proof/phase3-destroy/verify-destroyed.txt`).

## Reproduce

```bash
pnpm install
scripts/dev-up.sh            # local stack on http://localhost:8080
scripts/test-all.sh          # lint, Jest, marble, Storybook, Playwright, perf (5 min), Lighthouse
az login
scripts/deploy.sh && scripts/cloud-test.sh
scripts/destroy.sh && scripts/verify-destroyed.sh
```
