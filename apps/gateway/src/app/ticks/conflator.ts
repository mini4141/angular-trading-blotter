import { rowId, Tick, TickFrame } from '@atb/models';

/** Keeps the latest tick per row between flushes, so a frame carries each changed row once. */
export class Conflator {
  private pending = new Map<string, Tick>();
  private received = 0;
  private seq = 0;

  add(ticks: Tick[]) {
    this.received += ticks.length;
    for (const t of ticks) this.pending.set(rowId(t), t);
  }

  /** Returns the delta frame, or null when nothing arrived since the last flush. */
  flush(now = Date.now()): TickFrame | null {
    if (this.pending.size === 0) return null;
    const frame: TickFrame = { seq: ++this.seq, ts: now, received: this.received, ticks: [...this.pending.values()] };
    this.pending = new Map();
    this.received = 0;
    return frame;
  }
}
