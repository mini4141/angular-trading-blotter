import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, tap } from 'rxjs';
import { Tick } from '@atb/models';
import { TickBatch } from './tick-pipeline';

export const RATE_HISTORY = 60;

interface BlotterState {
  rowCount: number;
  issuers: string[];
  issuerFilter: string;
  paused: boolean;
  /** The last applied batch; the grid reads it and applies an AG Grid transaction. */
  batch: { seq: number; ticks: Tick[] };
  totalTicks: number;
  /** Ticks received in the current second, folded into `rateHistory` by `sampleRate`. */
  secondTicks: number;
  rateHistory: number[];
}

const initialState: BlotterState = {
  rowCount: 0,
  issuers: [],
  issuerFilter: '',
  paused: false,
  batch: { seq: 0, ticks: [] },
  totalTicks: 0,
  secondTicks: 0,
  rateHistory: [],
};

export const BlotterStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ rateHistory }) => ({
    ticksPerSecond: computed(() => rateHistory().at(-1) ?? 0),
  })),
  withMethods((store) => {
    const applyBatch = (b: TickBatch) =>
      patchState(store, (s) => ({ batch: { seq: b.seq, ticks: b.ticks }, totalTicks: b.totalReceived, secondTicks: s.secondTicks + b.received }));
    const sampleRate = () =>
      patchState(store, (s) => ({ rateHistory: [...s.rateHistory, s.secondTicks].slice(-RATE_HISTORY), secondTicks: 0 }));
    return {
      applyBatch,
      sampleRate,
      setUniverse(rowCount: number, issuers: string[]) {
        patchState(store, { rowCount, issuers });
      },
      setIssuerFilter(issuerFilter: string) {
        patchState(store, { issuerFilter });
      },
      setPaused(paused: boolean) {
        patchState(store, { paused });
      },
      /** Feeds batches from an observable; the store owns the subscription and ends it when it is destroyed. */
      connect: rxMethod<TickBatch>(pipe(tap(applyBatch))),
      /** One sample per clock tick (the page passes `interval(1000)`). */
      connectClock: rxMethod<number>(pipe(tap(sampleRate))),
    };
  }),
);
