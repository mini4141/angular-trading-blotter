# SPECS.md: Angular Trading Blotter

## 1. Summary

A trading screen for a fixed-income and ETF desk. A **tick simulator** publishes quotes for 2,000 instruments to Redis; a **NestJS gateway** fans them out over WebSockets and stores orders in MongoDB. The **Angular shell** batches the stream with RxJS, keeps state in an NgRx Signal Store and renders a virtualised AG Grid blotter with price flashes and a depth bar. The **order ticket** is a separate Nx app loaded through Module Federation. Everything lives in one Nx monorepo with a shared UI library documented in Storybook.

**Demo story:**
1. Open the blotter; 50,000 rows load (instruments times venues).
2. Start the simulator at 10,000 ticks per second; prices flash, filters keep working.
3. Open the order ticket (federated remote), submit an order; it appears in the orders panel through the WebSocket.
4. Record a Chrome trace: frame times stay in budget.
5. Take heap snapshots at 0 and 5 minutes: no growth beyond 10 percent.
6. Repeat 1 to 3 on Azure.

## 2. Requirement coverage matrix

Each row is a requirement found in the mapped jobs, in generic words (no company names). `Covered by` points to code or config. `Proof` points to a file in `proof/`.

| Requirement | Covered by | Proof |
|---|---|---|
| Complex Angular application in a large codebase | `apps/shell`, `libs/*` | `screenshots/01-blotter.png` |
| Change detection, OnPush, Zone.js, Signals, standalone, lazy loading, DI | shell components and routes | `docs/change-detection.md` |
| Advanced RxJS: composition, higher-order operators, subscription management | `libs/data-access/ticks` | `tests/marble.txt` |
| Advanced TypeScript and architecture | Nx libs with module boundaries lint | `logs/nx-lint.txt` |
| Real-time market data UI | WebSocket stream, AG Grid deltas | `screenshots/02-ticks.png` |
| Performance optimisation and memory | trace and heap snapshot scripts | `logs/perf-trace.txt`, `logs/heap.txt` |
| Unit and integration tests | Jest, TestBed | `tests/jest-*.xml` |
| NgRx or Signal Store, Nx, microfrontends, Module Federation | Signal Store, order-ticket remote | `screenshots/03-order-ticket.png` |
| Shared UI library and design system | `libs/shared-ui`, Storybook | `screenshots/05-storybook.png` |
| WebSockets, data grids, high-frequency updates | gateway, AG Grid | `logs/ws-rate.txt` |
| Node.js, NestJS, MongoDB, Redis, Docker, end-to-end tests | `apps/gateway`, Playwright | `tests/playwright-report/` |

Mapped jobs (internal, kept out of the repo): 18. Headline items: Angular, RxJS, Signals, real-time grid, performance.

## 3. Architecture

```mermaid
flowchart LR
  SIM[tick simulator] -->|publish| R[(Redis)]
  R -->|subscribe| GW[NestJS gateway]
  GW -->|WebSocket| SH[Angular shell]
  SH --> ST[Signal Store] --> GR[AG Grid blotter]
  SH -->|Module Federation| OT[order ticket remote]
  OT -->|REST| GW
  GW --> M[(MongoDB)]
```

## 4. Repository layout

```
apps/shell  order-ticket  gateway  simulator
libs/shared-ui  data-access/ticks  data-access/orders  models
tools/perf (trace and heap scripts)
infra/  scripts/  e2e/  docs/  proof/   nx.json  package.json
```

## 5. Features (end-to-end)

### F1: Tick stream
- Simulator publishes random-walk quotes; gateway batches per 50 ms and sends delta frames over WebSockets; reconnect with backoff.
- **Accept:** the client receives the configured rate (logged ticks per second).

### F2: Blotter
- RxJS `bufferTime` and `scan` merge deltas into the Signal Store; AG Grid applies transactions with `getRowId`; price cell flashes up or down.
- **Accept:** 50,000 rows scroll smoothly; a filter by issuer still updates.

### F3: Order ticket remote
- Separate Nx app exposed through Module Federation; reactive form; `POST /orders`; confirmation from the WebSocket.
- **Accept:** a submitted order appears in the orders panel.

### F4: Shared UI and Storybook
- Button, price cell, depth bar, toast, panel; every component has a story and an interaction test.
- **Accept:** the Storybook build passes and the blotter uses only these components.

### F5: Performance and memory
- `tools/perf` drives Chrome through Playwright with CDP: trace frame times at 10,000 ticks per second, heap snapshots at 0 and 5 minutes.
- **Accept:** p95 frame time under 16 ms; heap growth under 10 percent.

## 6. Data model

- MongoDB `instruments{_id, isin, issuer, type, venue}`, `orders{_id, isin, side, qty, price, status, ts}`
- Tick frame `{isin, bid, ask, last, ts}`; Redis key `last:<isin>`

## 7. Interfaces

- **WebSocket:** `/ws/ticks` (delta frames), `/ws/orders` (order updates)
- **REST:** `GET /instruments`, `POST /orders`, `GET /orders`, `GET /healthz`

## 8. Test plan

| Layer | Test |
|---|---|
| Unit | Jest: Signal Store reducers, price cell, TestBed for the blotter |
| RxJS | marble test for the batching pipeline |
| Components | Storybook interaction tests |
| End-to-end | Playwright: load, filter, order round trip |
| Performance | trace and heap scripts with thresholds |
| Web quality | Lighthouse CI on the shell |

## 9. Phase 1: Local

Docker Compose runs MongoDB, Redis, the gateway and the simulator; Nx serves the shell and the remote.

- [ ] `tests/`: Jest, marble, Storybook, Playwright reports
- [ ] `logs/`: perf-trace, heap, ws-rate, nx-lint, nx-graph
- [ ] `screenshots/01-blotter.png`, `02-ticks.png`, `03-order-ticket.png`, `04-nx-graph.png`, `05-storybook.png`, `06-ci.png`

## 10. Phase 2: Cloud (Azure)

| Local | Azure |
|---|---|
| Nx dev server | Static Web Apps (or Blob static website) for shell and remote |
| gateway and simulator containers | Container Apps |
| MongoDB container | Cosmos DB for MongoDB |
| Redis container | Redis container app |
| local registry | ACR |

`scripts/deploy.sh`:
1. `terraform apply` creates the group, Container Apps environment, ACR, Cosmos DB account, static site and Log Analytics.
2. Build and push the gateway and simulator; build and upload the shell and remote.
3. Seed instruments.
4. Run the Playwright suite and a shortened performance run against the public URL.

- [ ] `screenshots/01-cloud-blotter.png`, `02-cloud-order-ticket.png`
- [ ] `logs/cloud-perf.txt`, `resources.txt`

## 11. Phase 3: Destroy

`destroy.sh` scales apps to 0, empties ACR and the static container, then deletes the resource group. `verify-destroyed.sh` checks for no resource group, Cosmos DB account, ACR or static site.

## 12. Out of scope

No real market data, no order routing or risk checks, no authentication beyond a fixed demo user.
