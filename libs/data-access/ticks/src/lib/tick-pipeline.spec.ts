import { TestScheduler } from 'rxjs/testing';
import { Tick, TickFrame } from '@atb/models';
import { batchTicks } from './tick-pipeline';

const tick = (isin: string, last: number): Tick => ({ isin, venue: 'XLON', bid: last, ask: last, last, bidSize: 1, askSize: 1, ts: 0 });
const frame = (received: number, ...ticks: Tick[]): TickFrame => ({ seq: 0, ts: 0, received, ticks });

describe('batchTicks (marble)', () => {
  it('buffers frames per window, drops empty windows and conflates per row', () => {
    const scheduler = new TestScheduler((actual, expected) => expect(actual).toEqual(expected));
    scheduler.run(({ cold, expectObservable }) => {
      // Frames every 5 ms in the first window, nothing in the second, one frame in the third.
      const frames = cold('a----b---- ---------- -----c', {
        a: frame(2, tick('A', 100), tick('B', 50)),
        b: frame(1, tick('A', 101)),
        c: frame(4, tick('B', 51)),
      });
      const out = frames.pipe(batchTicks(10, scheduler));
      expectObservable(out, '^ 35ms !').toBe('---------- x--------- ---------- y', {
        x: { seq: 1, ticks: [tick('A', 101), tick('B', 50)], received: 3, totalReceived: 3 },
        y: { seq: 2, ticks: [tick('B', 51)], received: 4, totalReceived: 7 },
      });
    });
  });
});
