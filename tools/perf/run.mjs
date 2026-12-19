// Headline performance test (SPECS.md F5). Drives headless Chromium through Playwright and CDP:
//  1. opens the blotter with the simulator at 10,000 ticks/s and checks the feed rate,
//  2. records a Chrome trace (before any heap snapshot, so the snapshot's GC pauses stay out of it) and computes main-thread busy time per 16.7 ms frame (p50/p95/p99, long tasks),
//  3. forces GC and takes heap snapshots at 0 and after PERF_SECONDS (default 300 s), and fails when
//     p95 >= 16 ms or the heap grows by 10 % or more.
// Writes perf-trace.txt, heap.txt and perf-summary.json to OUT_DIR; snapshot and trace files go to .local/perf.
import { chromium } from '@playwright/test';
import { createWriteStream, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:8080';
const GATEWAY_URL = process.env.GATEWAY_URL ?? 'http://localhost:3000';
const SECONDS = Number(process.env.PERF_SECONDS ?? 300);
const TRACE_SECONDS = Number(process.env.TRACE_SECONDS ?? 15);
const OUT_DIR = process.env.OUT_DIR ?? 'dist/perf';
const SNAP_DIR = '.local/perf';
const FRAME_MS = 1000 / 60;
mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(SNAP_DIR, { recursive: true });

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
const mb = (b) => (b / 1024 / 1024).toFixed(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function snapshot(cdp, file) {
  const out = createWriteStream(file);
  const onChunk = (e) => out.write(e.chunk);
  cdp.on('HeapProfiler.addHeapSnapshotChunk', onChunk);
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  cdp.off('HeapProfiler.addHeapSnapshotChunk', onChunk);
  await new Promise((r) => out.end(r));
  return statSync(file).size;
}

async function heapAfterGc(cdp) {
  for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage');
  return (await cdp.send('Runtime.getHeapUsage')).usedSize;
}

async function trace(cdp, seconds) {
  const events = [];
  const onData = (e) => events.push(...e.value);
  cdp.on('Tracing.dataCollected', onData);
  await cdp.send('Tracing.start', {
    transferMode: 'ReportEvents',
    traceConfig: { includedCategories: ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline.frame', '__metadata'] },
  });
  await sleep(seconds * 1000);
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.end');
  await done;
  cdp.off('Tracing.dataCollected', onData);
  return events;
}

/** Main-thread busy time per 16.7 ms window, from the top-level tasks of the renderer main thread. */
function analyse(events, seconds) {
  // The page's renderer main thread: the CrRendererMain with the most top-level tasks.
  const isTask = (e) => e.ph === 'X' && (e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask') && e.dur;
  const mains = events.filter((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain');
  const count = (m) => events.filter((e) => isTask(e) && e.pid === m.pid && e.tid === m.tid).length;
  const main = mains.sort((a, b) => count(b) - count(a))[0];
  const tasks = events.filter((e) => isTask(e) && e.pid === main?.pid && e.tid === main?.tid);
  if (tasks.length === 0) throw new Error('no main-thread tasks in the trace');
  const t0 = Math.min(...tasks.map((t) => t.ts));
  const windows = new Float64Array(Math.ceil((seconds * 1000) / FRAME_MS) + 2);
  for (const t of tasks) {
    const start = (t.ts - t0) / 1000;
    const end = start + t.dur / 1000;
    // Split each task across the 16.7 ms windows it overlaps (index-based, so float rounding cannot stall it).
    for (let w = Math.floor(start / FRAME_MS); w < windows.length && w * FRAME_MS < end; w++) {
      windows[w] += Math.max(0, Math.min(end, (w + 1) * FRAME_MS) - Math.max(start, w * FRAME_MS));
    }
  }
  const busy = [...windows].sort((a, b) => a - b);
  const frames = events.filter((e) => e.name === 'DrawFrame' || e.name === 'Graphics.Pipeline' && e.args?.step === 'SubmitCompositorFrame').length;
  return {
    windows: windows.length,
    tasks: tasks.length,
    longTasks: tasks.filter((t) => t.dur / 1000 > 50).length,
    maxTaskMs: Math.max(...tasks.map((t) => t.dur / 1000)),
    p50: pct(busy, 50),
    p95: pct(busy, 95),
    p99: pct(busy, 99),
    over16: busy.filter((b) => b > 16).length,
    drawFrames: frames,
  };
}

const browser = await chromium.launch({ headless: true, args: ['--enable-precise-memory-info'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const cdp = await page.context().newCDPSession(page);
await page.goto(BASE_URL);
await page.getByTestId('row-count').filter({ hasText: '50,000' }).waitFor({ timeout: 60_000 });
await page.addScriptTag({
  content: `window.__frames=[];(function f(t){window.__frames.push(t);if(window.__frames.length>20000)window.__frames.splice(0,10000);requestAnimationFrame(f)})(performance.now());`,
});
log('blotter loaded; warming up 10 s');
await sleep(10_000);
const stats0 = await (await fetch(`${GATEWAY_URL}/stats`)).json();
const clientRate0 = await page.getByTestId('tick-rate').innerText();
log(`gateway in ${stats0.inPerSec}/s out ${stats0.outPerSec}/s, client ${clientRate0}/s`);

log(`tracing ${TRACE_SECONDS} s`);
const events = await trace(cdp, TRACE_SECONDS);
writeFileSync(join(SNAP_DIR, 'trace.json'), JSON.stringify({ traceEvents: events }));
const frames = analyse(events, TRACE_SECONDS);
const raf = await page.evaluate(() => {
  const f = window.__frames.slice(-60 * 15);
  const d = f.slice(1).map((t, i) => t - f[i]).sort((a, b) => a - b);
  return { count: d.length, p50: d[Math.floor(d.length * 0.5)], p95: d[Math.floor(d.length * 0.95)], dropped: d.filter((x) => x > 25).length };
});
log(`frames: busy p95 ${frames.p95.toFixed(2)} ms, rAF p95 ${raf.p95.toFixed(1)} ms, long tasks ${frames.longTasks}`);

const heap0 = await heapAfterGc(cdp);
const snap0 = await snapshot(cdp, join(SNAP_DIR, 'heap-0min.heapsnapshot'));
log(`heap 0: used ${mb(heap0)} MB, snapshot ${mb(snap0)} MB`);
const started = Date.now();

const samples = [];
while (Date.now() - started < SECONDS * 1000) {
  await sleep(Math.min(30_000, SECONDS * 1000 - (Date.now() - started)));
  const used = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  const rate = await page.getByTestId('tick-rate').innerText();
  samples.push({ t: Math.round((Date.now() - started) / 1000), usedMb: Number(mb(used)), clientRate: rate });
  log(`t+${samples.at(-1).t}s heap ${mb(used)} MB (before GC), client ${rate}/s`);
}
const heap1 = await heapAfterGc(cdp);
const snap1 = await snapshot(cdp, join(SNAP_DIR, `heap-${Math.round(SECONDS / 60)}min.heapsnapshot`));
const stats1 = await (await fetch(`${GATEWAY_URL}/stats`)).json();
const growth = ((heap1 - heap0) / heap0) * 100;
log(`heap end: used ${mb(heap1)} MB, snapshot ${mb(snap1)} MB, growth ${growth.toFixed(2)} %`);
await browser.close();

const pass = { frames: frames.p95 < 16, heap: growth < 10 };
const summary = { baseUrl: BASE_URL, seconds: SECONDS, traceSeconds: TRACE_SECONDS, gateway: { start: stats0, end: stats1 }, frames, raf, heap: { startBytes: heap0, endBytes: heap1, growthPct: growth, snapshotBytes: [snap0, snap1] }, samples, pass };
writeFileSync(join(OUT_DIR, 'perf-summary.json'), JSON.stringify(summary, null, 2));
writeFileSync(
  join(OUT_DIR, 'perf-trace.txt'),
  [
    `Chrome trace summary (${new Date().toISOString()}), ${BASE_URL}, viewport 1600x900, headless Chromium`,
    `Feed: simulator 10,000 ticks/s over 2,000 instruments x 25 venues; gateway in ${stats0.inPerSec}/s, out ${stats0.outPerSec}/s after conflation, ${stats0.framesPerSec} frames/s; client counter ${clientRate0}/s`,
    `Trace window: ${TRACE_SECONDS} s, ${frames.tasks} main-thread tasks, ${frames.windows} frame windows of 16.7 ms`,
    `Main-thread busy time per frame: p50 ${frames.p50.toFixed(2)} ms, p95 ${frames.p95.toFixed(2)} ms, p99 ${frames.p99.toFixed(2)} ms; windows over 16 ms: ${frames.over16}`,
    `Long tasks (> 50 ms): ${frames.longTasks}; longest task ${frames.maxTaskMs.toFixed(1)} ms`,
    `requestAnimationFrame intervals: p50 ${raf.p50.toFixed(2)} ms, p95 ${raf.p95.toFixed(2)} ms, intervals > 25 ms: ${raf.dropped} of ${raf.count}`,
    `Budget: p95 busy time < 16 ms -> ${pass.frames ? 'PASS' : 'FAIL'}`,
  ].join('\n') + '\n',
);
writeFileSync(
  join(OUT_DIR, 'heap.txt'),
  [
    `Heap snapshots (${new Date().toISOString()}), forced GC before each`,
    `t=0:     used JS heap ${mb(heap0)} MB, snapshot file ${mb(snap0)} MB`,
    `t=${SECONDS}s: used JS heap ${mb(heap1)} MB, snapshot file ${mb(snap1)} MB`,
    `Growth: ${growth.toFixed(2)} % (budget < 10 %) -> ${pass.heap ? 'PASS' : 'FAIL'}`,
    `Samples every 30 s (before GC): ${samples.map((s) => `t+${s.t}s ${s.usedMb} MB`).join(', ')}`,
    `Ticks processed during the run: ${stats1.inPerSec}/s at the end`,
  ].join('\n') + '\n',
);
console.log(`RESULT frames ${pass.frames ? 'PASS' : 'FAIL'} heap ${pass.heap ? 'PASS' : 'FAIL'}`);
// exitCode, not process.exit(): exiting while the CDP pipe closes trips a libuv assertion on Windows.
process.exitCode = pass.frames && pass.heap ? 0 : 1;
