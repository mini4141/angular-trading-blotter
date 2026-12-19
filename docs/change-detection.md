# Change detection and data flow

How the blotter keeps a 50,000-row grid smooth at 10,000 ticks per second.

## Decisions

| Topic | Choice | Where |
|---|---|---|
| Zone.js | **Zoneless** in the shell and the order ticket (`provideExperimentalZonelessChangeDetection()`), `zone.js` removed from the build polyfills. Change detection runs only when a signal read by a template changes or a template event fires. Zone.js stays only where a library needs it: Jest (jest-preset-angular's zone test environment) and Storybook's Angular renderer. | `apps/*/src/app/app.config.ts`, `project.json` polyfills |
| Components | All standalone, all `ChangeDetectionStrategy.OnPush`. | every `*.component.ts` |
| State | NgRx Signal Store (`BlotterStore`, `OrdersStore`), `providedIn: 'root'`. Templates read signals; `computed` derives tick rate and chart points. | `libs/data-access/*` |
| Streams | RxJS for transport and batching; `rxMethod` hands streams to the store, which owns the subscription and ends it with the caller's injector. A lint rule forbids `subscribe()` in components unless `takeUntilDestroyed` is in the chain. | `tick-pipeline.ts`, `eslint.config.mjs` |
| Lazy loading | The blotter page is a lazy route (`loadComponent`); the order ticket is a lazy child route loaded through Module Federation (`loadRemote`); the rate chart is a `@defer (on idle)` block. | `app.routes.ts`, `blotter-page.component.ts` |
| DI | `inject()` everywhere; runtime config (`APP_CONFIG`) provided at bootstrap from `config.json`; the remote inherits the shell's root injector, so both share one `OrdersStore`. | `bootstrap.ts`, `config.ts` |

## Tick path

```mermaid
flowchart LR
  WS["/ws/ticks<br/>delta frame every 50 ms<br/>(~500 rows)"] -->|webSocket + retry backoff| SW["switchMap(paused?)"]
  SW --> BT["bufferTime(100)"] --> F["filter(non-empty)"] --> SC["scan: conflate per row,<br/>running totals"]
  SC -->|rxMethod| ST["BlotterStore.batch signal"]
  ST -->|effect| G{"row rendered?"}
  G -->|yes| U["rowNode.updateData()<br/>cell refresh + flash"]
  G -->|no| S["stale set<br/>(flushed on viewportChanged)"]
```

1. The gateway conflates Redis ticks to the latest per row and sends a delta frame every 50 ms (about 500 rows per frame at 10,000 ticks/s).
2. `batchTicks(100)` merges two frames per UI batch: `bufferTime` groups them, `scan` keeps the latest tick per row and running totals. Covered by a marble test.
3. The store holds only the last batch and counters, not 50,000 prices: no 50,000-entry immutable copy per update.
4. The grid component keeps all latest values in a plain `Map` and sends AG Grid **only the rows it has rendered** (viewport plus row buffer, about 40 rows): `rowNode.updateData()` refreshes and flashes those cells without re-running the 50,000-row client-side model. Rows that change off screen are marked stale and pushed when `viewportChanged` reports them rendered. Prices drive neither the sort nor the filter (the filter is by issuer), so the row model never needs those updates.

## Measured effect (headless Chromium, 1600x900, 15 s trace at 10,000 ticks/s)

| Version | Busy time per frame p50 / p95 | Long tasks | rAF intervals > 25 ms |
|---|---|---|---|
| `applyTransactionAsync` with every changed row (~1,000 per 100 ms) | 6.7 / 16.7 ms (30 % of frames saturated) | 12 | many |
| `applyTransaction` with rendered rows only | 2.4 / 16.6 ms (10 % saturated) | 0 | 33 of 899 |
| `rowNode.updateData` with rendered rows only (final) | 2.0 / 8.4 ms | 0 | 0 of 899 |

The full five-minute run with heap snapshots is in `proof/phase1-local/logs/perf-trace.txt` and `heap.txt`.
