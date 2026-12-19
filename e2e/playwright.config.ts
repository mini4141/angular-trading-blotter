import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests against a running stack: locally `scripts/dev-up.sh` (nginx on :8080 serving the production
 * builds), in the cloud the static website URL (BASE_URL). Reports go to REPORT_DIR (the phase's proof/tests).
 */
const baseURL = process.env['BASE_URL'] || 'http://localhost:8080';
const reportDir = process.env['REPORT_DIR'] || '../dist/e2e-report';

export default defineConfig({
  testDir: './src',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: process.env['CI'] ? 1 : 0,
  workers: 1,
  outputDir: '../dist/e2e-results',
  reporter: [
    ['list'],
    ['junit', { outputFile: `${reportDir}/playwright-junit.xml` }],
    ['html', { outputFolder: `${reportDir}/playwright-report`, open: 'never' }],
  ],
  use: { baseURL, trace: 'retain-on-failure', viewport: { width: 1600, height: 900 } },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1600, height: 900 } } }],
});
