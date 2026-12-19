import { Tick } from '@atb/models';
import { Conflator } from './conflator';

const tick = (isin: string, venue: string, last: number): Tick => ({ isin, venue, bid: last - 0.01, ask: last + 0.01, last, bidSize: 1, askSize: 1, ts: 0 });

describe('Conflator', () => {
  it('keeps the latest tick per row and counts what it received', () => {
    const c = new Conflator();
    c.add([tick('A', 'X', 100), tick('B', 'X', 50)]);
    c.add([tick('A', 'X', 101)]);
    const frame = c.flush(1);
    expect(frame).toMatchObject({ seq: 1, received: 3 });
    expect(frame?.ticks.map((t) => t.last)).toEqual([101, 50]);
    expect(c.flush()).toBeNull();
  });
});
