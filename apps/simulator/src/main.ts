import { createServer } from 'node:http';
import Redis from 'ioredis';
import { generateInstruments, prng, Tick, VENUES } from '@atb/models';

/**
 * Tick simulator: random-walk quotes for 2,000 instruments on 25 venues, published to the Redis channel `ticks`
 * in small batches, with the last tick per ISIN kept in `last:<isin>`. The rate can be changed at run time
 * through the Redis key `sim:rate` (ticks per second), so tests can slow it down or speed it up.
 */
const REDIS_URL = process.env['REDIS_URL'] ?? 'redis://localhost:6379';
const DEFAULT_RATE = Number(process.env['TICK_RATE'] ?? 10000);
const BATCH_MS = Number(process.env['BATCH_MS'] ?? 10);
const PORT = Number(process.env['PORT'] ?? 8080);

const log = (msg: string, extra: Record<string, unknown> = {}) =>
  process.stdout.write(JSON.stringify({ ts: new Date().toISOString(), level: 'info', context: 'Simulator', msg, ...extra }) + '\n');

const instruments = generateInstruments();
const mids = instruments.map((i) => i.basePrice);
const rnd = prng(7);
const redis = new Redis(REDIS_URL, { connectionName: 'simulator', maxRetriesPerRequest: null });

let rate = DEFAULT_RATE;
let carry = 0;
let last = Date.now();
let published = 0;
let windowStart = Date.now();
let stats = { perSec: 0, rate };

function makeTick(now: number): Tick {
  const i = Math.floor(rnd() * instruments.length);
  const v = Math.floor(rnd() * VENUES.length);
  const step = mids[i] * 0.0004 * (rnd() - 0.5);
  mids[i] = Math.max(1, mids[i] + step);
  const venueSkew = (v - 12) * 0.0005;
  const mid = mids[i] + venueSkew;
  const half = 0.005 + rnd() * 0.02;
  const r = (x: number) => Math.round(x * 1000) / 1000;
  return {
    isin: instruments[i].isin,
    venue: VENUES[v],
    bid: r(mid - half),
    ask: r(mid + half),
    last: r(mid + (rnd() - 0.5) * half),
    bidSize: Math.ceil(rnd() * 50) * 100_000,
    askSize: Math.ceil(rnd() * 50) * 100_000,
    ts: now,
  };
}

function publish() {
  const now = Date.now();
  // Drift-corrected: emit as many ticks as the elapsed time asks for at the current rate.
  carry += ((now - last) / 1000) * rate;
  last = now;
  const n = Math.floor(carry);
  if (n === 0) return;
  carry -= n;
  const ticks = Array.from({ length: n }, () => makeTick(now));
  const p = redis.pipeline();
  p.publish('ticks', JSON.stringify(ticks));
  for (const t of ticks) p.set(`last:${t.isin}`, JSON.stringify(t));
  p.exec().catch((e) => log('publish failed', { err: String(e) }));
  published += n;
}

async function readRate() {
  const v = await redis.get('sim:rate').catch(() => null);
  const next = v === null ? DEFAULT_RATE : Number(v);
  if (Number.isFinite(next) && next >= 0 && next !== rate) {
    rate = next;
    log('rate changed', { rate });
  }
}

function report() {
  const secs = (Date.now() - windowStart) / 1000;
  stats = { perSec: Math.round(published / secs), rate };
  published = 0;
  windowStart = Date.now();
  log('sim-rate', stats);
}

setInterval(publish, BATCH_MS);
setInterval(readRate, 1000);
setInterval(report, 5000);

createServer((req, res) => {
  const ok = req.url === '/healthz' ? { status: redis.status === 'ready' ? 'ok' : redis.status } : req.url === '/stats' ? stats : null;
  res.writeHead(ok ? 200 : 404, { 'content-type': 'application/json' }).end(JSON.stringify(ok ?? { error: 'not found' }));
}).listen(PORT, () => log('simulator started', { instruments: instruments.length, venues: VENUES.length, rate, batchMs: BATCH_MS, port: PORT }));

const stop = () => {
  redis.disconnect();
  process.exit(0);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
