# Decisions

One line each: date, decision, reason.

- 2026-12-19: Nx 20.8.4 with Angular 19.2, generated with `create-nx-workspace` and the Nx generators. Nx 20.8 is the last Nx line whose generators default to Angular 19.
- 2026-12-19: Node 24.12 (installed) instead of Node 22. Angular 19.2, NestJS 11 and Nx 20.8 support it; container images use `node:22.21-alpine`.
- 2026-12-19: pnpm 12 with the store in `.local/pnpm-store` and `allowBuilds` in `pnpm-workspace.yaml`. pnpm 12 fails installs with unapproved build scripts; an in-repo store makes cleanup exact.
- 2026-12-19: Order-ticket project name `orderTicket` in folder `apps/order-ticket`. Nx requires remote names to be JavaScript identifiers.
- 2026-12-19: `tools/mf/with-federation.ts` swaps an rspack `NormalModuleReplacementPlugin` for webpack's. Nx 20.8's `shareWorkspaceLibraries` defaults to rspack even in webpack builds, so the build failed with `__internal__registerBuiltinPlugin is not a function`.
- 2026-12-19: pnpm override `webpack: 5.105.0`. Several webpack copies in the tree broke the Angular build (`parser.nodeOfPath is not a function`); one copy, the one @angular-devkit/build-angular pins.
- 2026-12-19: The order ticket is registered at run time (`@module-federation/enhanced/runtime` `init` + `loadRemote`) from `config.json`, using the remote's `mf-manifest.json`. One build runs behind local nginx and on the Azure static website without compile-time URLs.
- 2026-12-19: Zoneless change detection (`provideExperimentalZonelessChangeDetection`) in the shell and the remote, `zone.js` removed from the polyfills. Zone.js stays only for Jest (jest-preset-angular's zone test environment) and Storybook's Angular renderer, which need it.
- 2026-12-19: Local Phase 1 serves the production builds through an nginx container (`web`, port 8080), shell at `/` and the remote at `/order-ticket/`, the same layout as the Azure static website. Playwright, the perf run and Lighthouse use it.
- 2026-12-19: Tick rows are instrument x venue (2,000 x 25 = 50,000); ticks carry `venue`, and Redis `last:<isin>` keeps the last tick per instrument.
- 2026-12-19: Gateway resubscribes to Redis `ticks` on every `ready` event. During the first-start seed, Redis dropped the subscriber and ioredis came back without the subscription.
- 2026-12-19: Playwright pinned to 1.65.2 (pnpm override): its Chromium build 1255 was already on the PC, so no new browser download.
- 2026-12-19: Lint rule against bare `subscribe()` in components is `no-restricted-syntax` (subscribe calls whose chain has no `takeUntilDestroyed`), not a type-aware rxjs plugin: eslint-plugin-rxjs-x 1.x needs ESLint 10.
- 2026-12-19: `@ngrx/signals` `rxMethod` owns the stream subscriptions (tick batches, clock, orders); it ends them with the caller's injector.
- 2026-12-19: Viewport-aware grid updates (`rowNode.updateData` for rendered rows, off-screen rows flushed when rendered). Trace before/after in `docs/change-detection.md`; the first version (rendered set only on `viewportChanged`) missed filter changes, caught by the CI e2e run, fixed by re-reading rendered rows every batch.
- 2026-12-19: Azure static website on a storage account (`$web`) instead of Static Web Apps: plain Terraform resource, one upload step, `.mjs` uploaded with `application/javascript` so the federated remote imports.
- 2026-12-19: Cosmos DB for MongoDB reachable only from the Container Apps subnet (service endpoint + VNet rule, no IP rules): private without a private endpoint. Server-side retry capability (`DisableRateLimitingResponses`) for the 50,000-row seed on serverless RUs; collections and the `ts` sort index created by Terraform.
- 2026-12-19: Log Analytics retention 30 days (the PerGB2018 minimum, not 1 day); the workspace is deleted with the resource group.
- 2026-12-19: Redis container app runs `redis-server --appendonly no` (azurerm turns an empty `--save ""` argument into nil and fails the apply).
- 2026-12-19: Simulator heap capped (`--max-old-space-size=256`) for the 1 GiB container app; RSS was about 770 MB uncapped.
- 2026-12-19: Gateway skips a frame for a client whose socket has more than 4 MB buffered (slow consumer). On Azure, with the test browser on a home connection far from the region, 172 frames were skipped over the cloud test session (about 3 minutes of connected clients at 20 frames/s). Rows in a skipped frame catch up on their next tick (each row ticks about every 5 s at 10,000 ticks/s over 50,000 rows); a per-client catch-up snapshot would close that gap.
