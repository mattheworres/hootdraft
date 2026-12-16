import { defineConfig, devices } from '@playwright/test';
import { clientBaseURL, clientUnderTest } from './helpers/client';
import { migratedRowsGrep } from './helpers/migrated-rows';

const HELPER_TESTS = /helpers\.spec\.ts/;
const onNewClient = clientUnderTest === 'angular';
// Each client has its own results: bin/check-e2e-fresh reads the AngularJS run, which a run on the new client must
// not delete
const resultsDir = onNewClient ? 'test-results-angular' : 'test-results';

export default defineConfig({
  testDir: './tests',
  outputDir: resultsDir,
  globalSetup: './global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The new client runs the rows that Phases 5 to 8 migrated (the Migrated column of docs/flow-inventory.md).
  // Playwright applies a -g filter on top of this one, so E2E_ALL_ROWS=1 turns it off to try a row before it is marked.
  grep: onNewClient && !process.env.E2E_ALL_ROWS ? migratedRowsGrep() : undefined,
  reporter: [
    process.env.CI ? ['github'] : ['list'],
    ['html', { open: 'never', outputFolder: onNewClient ? 'playwright-report-angular' : 'playwright-report' }],
    ['json', { outputFile: `${resultsDir}/results.json` }],
    ['./reporters/github-progress.ts'],
  ],
  use: {
    baseURL: clientBaseURL,
    trace: 'retain-on-failure',
    testIdAttribute: 'data-testid',
  },
  projects: [
    // Checks of the helpers in helpers/. They do not test a client, so one browser is enough.
    { name: 'helpers', testMatch: HELPER_TESTS, use: { ...devices['Desktop Chrome'] } },
    { name: 'chromium', testIgnore: HELPER_TESTS, use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testIgnore: HELPER_TESTS, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testIgnore: HELPER_TESTS, use: { ...devices['Desktop Safari'] } },
    { name: 'edge', testIgnore: HELPER_TESTS, use: { ...devices['Desktop Edge'], channel: 'msedge' } },
  ],
});
