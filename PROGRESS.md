# PROGRESS

Cloud window: 2026-12-19T03:42:43Z (first resource) to 04:26:57Z (destroy finished): 44 min, of which about 25 min was the Container Apps environment deletion. verify-destroyed exit 0.

## Disk baseline (operation 4, 2026-12-19 01:52Z)

- Free on C: 39.62 GB
- `docker system df`: 3 images (2.842 GB), 3 containers, 10 volumes (681 MB), build cache 0 B
- Containers before: roblox-trend-analytics-postgres-1, casebook-embeddings, casebook-vector-db (other projects, untouched)
- Networks before: bridge, casebook_default, host, kind, none, roblox-trend-analytics_default; kind clusters: none
- `docker_data.vhdx`: 10.22 GB
- Host caches before (measured while the workspace was being generated): npm-cache 1,405 MB, pnpm store 4,517 MB, pnpm-cache 1,570 MB, ms-playwright 5,917 MB (chromium up to 1255; Playwright pinned to 1.65.2, nothing new downloaded), ~/.cache 372 MB, Temp 5,080 MB
- This project keeps its pnpm store in `.local/pnpm-store` (gitignored, removed at cleanup)

## Phases

Note: the first deploy run failed at the Redis app (empty `--save` argument); fixed and re-run within the same window.


- [x] Phase 0: scaffold (Nx workspace, README, PROGRESS, DECISIONS, CI, .gitignore, .gitattributes, .env.example)
- [x] Phase 1: local build and proof (test-all 8/8 PASS, CI green on main)
- [x] Phase 2: cloud showcase (Azure): full proof, Playwright 3/3, perf p95 6.82 ms, heap -0.26 %
- [x] Phase 3: destroy and verify (12 resources destroyed, nothing billable remains)
- [x] Phase 4: write-up (docs/PORTFOLIO.md, README, proof index, DECISIONS, AI_USAGE)

## Requirement coverage (SPECS.md §2)

- [x] Complex Angular application in a large codebase (`apps/shell`, `libs/*`) -> `screenshots/01-blotter.png`
- [x] Change detection, OnPush, Zone.js, Signals, standalone, lazy loading, DI -> `docs/change-detection.md`
- [x] Advanced RxJS: composition, higher-order operators, subscription management -> `tests/marble.txt`
- [x] Advanced TypeScript and architecture (module boundaries lint) -> `logs/nx-lint.txt`
- [x] Real-time market data UI -> `screenshots/02-ticks.png`
- [x] Performance optimisation and memory -> `logs/perf-trace.txt`, `logs/heap.txt`
- [x] Unit and integration tests (Jest, TestBed) -> `tests/jest-*.xml`
- [x] NgRx Signal Store, Nx, microfrontends, Module Federation -> `screenshots/03-order-ticket.png`
- [x] Shared UI library and design system (Storybook) -> `screenshots/05-storybook.png`
- [x] WebSockets, data grids, high-frequency updates -> `logs/ws-rate.txt`
- [x] Node.js, NestJS, MongoDB, Redis, Docker, end-to-end tests -> `tests/playwright-report/`

## Stack items (CLAUDE.md §2)

- [x] TypeScript strict, SCSS, HTML
- [x] Angular 19: standalone, Signals, OnPush, lazy routes, `@defer`
- [x] RxJS: bufferTime, scan, switchMap, shareReplay
- [x] NgRx Signal Store
- [x] Nx monorepo (shell, order-ticket remote, gateway; shared UI, data-access, models), Module Federation
- [x] AG Grid Community: virtualised rows, delta updates, cell flash
- [x] WebSockets (NestJS `ws` gateway), throttled and batched stream
- [x] NestJS 11, MongoDB, Redis
- [x] Jest, RxJS marble tests, Storybook, Playwright, Lighthouse CI
- [x] Docker, Docker Compose
- [x] Azure: Blob static website, Container Apps, Cosmos DB for MongoDB, ACR, Log Analytics
- [x] Terraform (azurerm), GitHub Actions (Nx affected)
- [x] Markdown, Mermaid

## Phase 1: Local (SPECS.md §9)

- [x] `tests/`: Jest, marble, Storybook, Playwright reports
- [x] `logs/`: perf-trace, heap, ws-rate, nx-lint, nx-graph
- [x] `screenshots/01-blotter.png`, `02-ticks.png`, `03-order-ticket.png`, `04-nx-graph.png`, `05-storybook.png`, `06-ci.png`

## Phase 2: Cloud (SPECS.md §10)

- [x] `screenshots/01-cloud-blotter.png`, `02-cloud-order-ticket.png`
- [x] `logs/cloud-perf.txt`, `resources.txt`

## Phase 3: Destroy (SPECS.md §11)

- [x] `destroy.sh` scales apps to 0, empties ACR and the static container, deletes the resource group
- [x] `verify-destroyed.sh`: no resource group, Cosmos DB account, ACR or static site
