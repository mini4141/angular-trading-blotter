import { Instrument, InstrumentType } from './models';

export const INSTRUMENT_COUNT = 2000;
export const VENUES = [
  'XLON', 'XPAR', 'XAMS', 'XETR', 'XMIL', 'XMAD', 'XSWX', 'XSTO', 'XCSE', 'XHEL',
  'XOSL', 'XWBO', 'XBRU', 'XLIS', 'XDUB', 'TRWB', 'MTSE', 'BTFE', 'EBMX', 'TREU',
  'MAEL', 'BGCF', 'TWEM', 'ICAP', 'TPEQ',
] as const;

const ISSUERS = [
  'Republic of Arcadia', 'Kingdom of Borealis', 'Federal State Caldera', 'Dunmore Bank', 'Eastgate Energy',
  'Fairhaven Telecom', 'Granite Utilities', 'Harbor Logistics', 'Ironwood Mining', 'Juniper Pharma',
  'Kestrel Motors', 'Lumen Retail', 'Meridian Insurance', 'Northwind Airlines', 'Orchid Foods',
  'Pinecrest Chemicals', 'Quarry Steel', 'Riverside Health', 'Summit Semis', 'Tidewater Shipping',
  'Umbra Media', 'Vantage Capital', 'Willow Paper', 'Xenon Software', 'Yarrow Agri',
];

/** Small deterministic PRNG (mulberry32) so the gateway seed and the simulator agree on the universe. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface UniverseInstrument {
  isin: string;
  issuer: string;
  type: InstrumentType;
  basePrice: number;
}

/** The 2,000 instruments of the demo desk (fictional issuers, ISIN-shaped codes). */
export function generateInstruments(count = INSTRUMENT_COUNT): UniverseInstrument[] {
  const rnd = prng(42);
  const out: UniverseInstrument[] = [];
  for (let i = 0; i < count; i++) {
    const issuer = ISSUERS[Math.floor(rnd() * ISSUERS.length)];
    const type: InstrumentType = i % 10 < 3 ? 'GOVT' : i % 10 < 8 ? 'CORP' : 'ETF';
    const prefix = type === 'ETF' ? 'IE' : ['XS', 'DE', 'FR', 'NL', 'IT'][i % 5];
    const isin = `${prefix}${String(100000000 + i * 7919).slice(0, 9)}${i % 10}`;
    const basePrice = type === 'ETF' ? 20 + rnd() * 180 : 85 + rnd() * 30;
    out.push({ isin, issuer, type, basePrice: Math.round(basePrice * 1000) / 1000 });
  }
  return out;
}

/** One blotter row per instrument and venue: 2,000 x 25 = 50,000 rows. */
export function generateRows(count = INSTRUMENT_COUNT): Instrument[] {
  const rows: Instrument[] = [];
  for (const ins of generateInstruments(count)) {
    for (const venue of VENUES) {
      rows.push({ _id: `${ins.isin}:${venue}`, venue, ...ins });
    }
  }
  return rows;
}
