import { Instrument, Tick } from '@atb/models';

export type BlotterRow = Instrument & Pick<Tick, 'bid' | 'ask' | 'last' | 'bidSize' | 'askSize' | 'ts'>;

export const toRow = (i: Instrument): BlotterRow => ({
  ...i,
  bid: Math.round((i.basePrice - 0.01) * 1000) / 1000,
  ask: Math.round((i.basePrice + 0.01) * 1000) / 1000,
  last: i.basePrice,
  bidSize: 0,
  askSize: 0,
  ts: 0,
});
