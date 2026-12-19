import { asyncScheduler, filter, map, Observable, scan, SchedulerLike, bufferTime } from 'rxjs';
import { rowId, Tick, TickFrame } from '@atb/models';

/** What the store receives: the changed rows of one UI batch, conflated to the latest tick per row. */
export interface TickBatch {
  seq: number;
  ticks: Tick[];
  /** Ticks the gateway received for this batch (before any conflation). */
  received: number;
  /** Running total since the stream started. */
  totalReceived: number;
}

const EMPTY_BATCH: TickBatch = { seq: 0, ticks: [], received: 0, totalReceived: 0 };

/**
 * Gateway frames arrive every 50 ms. The UI applies them every `windowMs` (default 100 ms):
 * bufferTime groups frames, empty windows are dropped, scan conflates each window per row and keeps the totals.
 */
export function batchTicks(windowMs = 100, scheduler: SchedulerLike = asyncScheduler) {
  return (frames$: Observable<TickFrame>): Observable<TickBatch> =>
    frames$.pipe(
      bufferTime(windowMs, scheduler),
      filter((frames) => frames.length > 0),
      map((frames) => {
        const rows = new Map<string, Tick>();
        let received = 0;
        for (const f of frames) {
          received += f.received;
          for (const t of f.ticks) rows.set(rowId(t), t);
        }
        return { ticks: [...rows.values()], received };
      }),
      scan((acc, b) => ({ seq: acc.seq + 1, ticks: b.ticks, received: b.received, totalReceived: acc.totalReceived + b.received }), EMPTY_BATCH),
    );
}
