import { errors, Page } from '@playwright/test';

const IDLE_WAIT_MS = 5000;

/**
 * Waits for the network to go idle, but no longer than IDLE_WAIT_MS. With a completed reCAPTCHA box on the page,
 * Chromium sometimes never reports an idle network, though no request is pending. The cause is unknown, so the wait
 * is bounded: it gives up and the caller goes on.
 */
export async function waitForNetworkIdleBounded(page: Page): Promise<void> {
  try {
    await page.waitForLoadState('networkidle', { timeout: IDLE_WAIT_MS });
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) {
      throw error;
    }
  }
}
