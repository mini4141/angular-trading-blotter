import { expect, Page, test } from '@playwright/test';

const grid = (page: Page) => page.getByTestId('blotter-grid');
const firstRowCell = (page: Page, colId: string) => grid(page).locator(`.ag-center-cols-container .ag-row[row-index="0"] [col-id="${colId}"]`);

test('blotter loads 50,000 rows and prices stream in', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('row-count')).toHaveText('50,000');
  await expect(page.getByTestId('feed-status')).toHaveText('open');
  await expect(grid(page).locator('.ag-row').first()).toBeVisible();
  // At 10,000 ticks/s some visible price must change within a few seconds.
  const before = await grid(page).locator('.ag-center-cols-container [col-id="last"]').allInnerTexts();
  await expect
    .poll(async () => (await grid(page).locator('.ag-center-cols-container [col-id="last"]').allInnerTexts()).join('|'), { timeout: 10_000 })
    .not.toBe(before.join('|'));
  await expect.poll(async () => Number((await page.getByTestId('tick-rate').innerText()).replace(/,/g, ''))).toBeGreaterThan(1000);
});

test('issuer filter narrows the grid and filtered rows keep updating', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('row-count')).toHaveText('50,000');
  await page.getByLabel('Issuer').fill('Dunmore Bank');
  await expect.poll(async () => new Set(await grid(page).locator('.ag-row [col-id="issuer"]').allInnerTexts())).toEqual(new Set(['Dunmore Bank']));
  const first = await firstRowCell(page, 'ts').innerText();
  await expect.poll(async () => firstRowCell(page, 'ts').innerText(), { timeout: 20_000 }).not.toBe(first);
});

test('order ticket (federated remote) submits an order that comes back over the WebSocket', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('row-count')).toHaveText('50,000');
  const isin = await grid(page).locator('.ag-center-cols-container .ag-row[row-index="3"] [col-id="isin"], .ag-pinned-left-cols-container .ag-row[row-index="3"] [col-id="isin"]').first().innerText();
  await grid(page).locator('.ag-center-cols-container .ag-row[row-index="3"] [col-id="venue"]').click();
  const ticket = page.getByTestId('order-ticket');
  await expect(ticket).toBeVisible();
  await expect(page.getByTestId('ticket-isin')).toHaveValue(isin);
  await page.getByTestId('ticket-qty').fill('2500000');
  await ticket.getByRole('button', { name: /Buy/ }).click();
  const row = page.getByTestId('orders-table').locator('tbody tr').filter({ hasText: isin }).filter({ hasText: '2,500,000' }).first();
  await expect(row.getByTestId('order-status')).toHaveText('FILLED');
  await expect(page.getByRole('status').filter({ hasText: 'FILLED' }).first()).toBeVisible();
});
