import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './screenshots',
  // Not test-results/, which each run empties: bin/check-e2e-fresh reads the results of the suite there
  outputDir: './screenshot-results',
  globalSetup: './global-setup.ts',
  // One screen at a time, so that no other setup changes the data between the two captures of a screen
  workers: 1,
  // Below the timeout of the CI step, so that the run stops itself and still writes the report
  globalTimeout: 4 * 60_000,
  reporter: [['list'], ['./screenshots/reporter.ts']],
  use: {
    ...devices['Desktop Chrome'],
    testIdAttribute: 'data-testid',
  },
});
