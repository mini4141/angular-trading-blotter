// Renders `gh run view --json` output as a small HTML page for the 06-ci.png screenshot (no browser login needed).
import { readFileSync, writeFileSync } from 'node:fs';
const [input, output] = process.argv.slice(2);
const run = JSON.parse(readFileSync(input, 'utf8'));
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const icon = (c) => (c === 'success' ? '✔' : c === 'failure' ? '✘' : '•');
const steps = run.jobs.flatMap((j) => [`<h2>${icon(j.conclusion)} ${esc(j.name)} <small>${esc(j.conclusion)}</small></h2>`, '<ol>', ...j.steps.map((s) => `<li class="${s.conclusion}">${icon(s.conclusion)} ${esc(s.name)}</li>`), '</ol>']);
writeFileSync(
  output,
  `<!doctype html><meta charset="utf-8"><style>body{font:14px Segoe UI,system-ui;background:#0d1117;color:#e6edf3;padding:24px;width:900px}h1{font-size:18px}h2{font-size:15px}small{color:#8d96a0}li{padding:2px 0}.success{color:#3fb950}.failure{color:#f85149}.skipped{color:#8d96a0}code{color:#8d96a0}</style>
<h1>${icon(run.conclusion)} GitHub Actions CI: ${esc(run.displayTitle)} <small>(${esc(run.conclusion)})</small></h1>
<p><code>${esc(run.url)}</code><br><code>commit ${esc(run.headSha.slice(0, 12))} · ${esc(run.createdAt)}</code></p>${steps.join('\n')}`,
);
