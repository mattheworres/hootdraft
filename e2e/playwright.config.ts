import { defineConfig, devices } from '@playwright/test';
import { clientBaseURL, clientUnderTest } from './helpers/client';
import { migratedRowsGrep } from './helpers/migrated-rows';

const HELPER_TESTS = /helpers\.spec\.ts/;
const onNewClient = clientUnderTest === 'angular';

// The same test as bin/check-e2e-fresh: only projects in the arguments, and the projects of a whole suite. Workers
// load this file again with other arguments, so the main process decides once and passes the answer on in the
// environment.
function isWholeSuiteRun(): boolean {
  const args = process.argv.slice(2).filter((arg) => arg !== 'test');
  const projects = args.filter((arg) => arg.startsWith('--project=')).sort();

  if (projects.length !== args.length) {
    return false;
  }

  if (onNewClient) {
    return projects.length === 0 || projects.includes('--project=chromium');
  }

  return projects.join() === '--project=chromium,--project=helpers';
}
process.env.E2E_WHOLE_SUITE ??= isWholeSuiteRun() ? '1' : '0';

// bin/check-e2e-fresh reads the results, so locally only a whole-suite run may replace the results of its client.
// CI runs shards and uploads these folders from each.
function resultsDirectory(): string {
  const name = onNewClient ? 'test-results-angular' : 'test-results';
  const filteredName = onNewClient ? 'test-results-filtered-angular' : 'test-results-filtered';

  return process.env.CI || process.env.E2E_WHOLE_SUITE === '1' ? name : filteredName;
}
const resultsDir = resultsDirectory();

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
