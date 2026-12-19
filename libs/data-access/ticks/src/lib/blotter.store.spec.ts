import { TestBed } from '@angular/core/testing';
import { BlotterStore } from './blotter.store';

describe('BlotterStore', () => {
  it('applies batches and samples the tick rate', () => {
    const store = TestBed.inject(BlotterStore);
    store.applyBatch({ seq: 1, ticks: [], received: 600, totalReceived: 600 });
    store.applyBatch({ seq: 2, ticks: [], received: 400, totalReceived: 1000 });
    store.sampleRate();
    expect(store.batch().seq).toBe(2);
    expect(store.totalTicks()).toBe(1000);
    expect(store.ticksPerSecond()).toBe(1000);
  });
});
