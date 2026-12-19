// Proof screenshots, headless (CLAUDE.md §8). Usage: node tools/proof/shots.mjs <local|cloud> <outDir>
//   local: 01-blotter, 02-ticks, 03-order-ticket, 04-nx-graph, 05-storybook, 06-ci
//   cloud: 01-cloud-blotter, 02-cloud-order-ticket (BASE_URL = the static website)
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import { createServer } from 'http-server';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [mode = 'local', out = 'proof/phase1-local/screenshots'] = process.argv.slice(2);
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:8080';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const shot = async (name, opts = {}) => {
  await page.screenshot({ path: join(out, name), ...opts });
  console.log('saved', join(out, name));
};
const grid = () => page.getByTestId('blotter-grid');

async function blotter(prefix) {
  await page.goto(BASE_URL);
  await page.getByTestId('row-count').filter({ hasText: '50,000' }).waitFor({ timeout: 60_000 });
  await page.getByTestId('rate-chart').waitFor();
  await page.waitForTimeout(8000); // let the rate chart fill and the prices move
  await shot(`${prefix}blotter.png`);
}

async function ticket(name) {
  await grid().locator('.ag-center-cols-container .ag-row[row-index="2"] [col-id="venue"]').click();
  await page.getByTestId('order-ticket').waitFor();
  await page.getByTestId('ticket-qty').fill('3000000');
  await page.getByTestId('order-ticket').getByRole('button', { name: /Buy/ }).click();
  await page.getByRole('status').filter({ hasText: 'FILLED' }).first().waitFor();
  await page.getByTestId('orders-table').getByText('FILLED').first().waitFor();
  await page.waitForTimeout(500);
  await shot(name);
}

if (mode === 'cloud') {
  await blotter('01-cloud-');
  await ticket('02-cloud-order-ticket.png');
} else {
  await blotter('01-');
  // 02: the grid mid-flash with the feed counters, cropped to the header and the first rows.
  await page.waitForTimeout(150);
  await shot('02-ticks.png', { clip: { x: 0, y: 0, width: 1600, height: 520 } });
  await ticket('03-order-ticket.png');

  const graph = resolve('dist/graph/index.html');
  if (existsSync(graph)) {
    await page.goto(pathToFileURL(graph).href);
    await page.getByRole('button', { name: 'Show all projects' }).click();
    await page.waitForTimeout(4000);
    await shot('04-nx-graph.png');
  }

  if (existsSync('dist/storybook/shared-ui/index.html')) {
    const server = createServer({ root: 'dist/storybook/shared-ui', cache: -1, silent: true });
    await new Promise((r) => server.listen(6108, '127.0.0.1', r));
    await page.goto('http://127.0.0.1:6108/?path=/story/shared-ui-toasts--stack');
    await page.waitForTimeout(5000);
    await shot('05-storybook.png');
    server.close();
  }

  const ci = resolve('dist/ci/ci.html');
  if (existsSync(ci)) {
    await page.goto(pathToFileURL(ci).href);
    await shot('06-ci.png', { fullPage: true });
  }
}
await browser.close();
