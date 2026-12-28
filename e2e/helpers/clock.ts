import { Page } from '@playwright/test';

/**
 * Installs the Playwright clock. Call it before `goto`: the correction applies from the next page load.
 *
 * Playwright 1.65.1 makes a zero-delay timer that is set inside a timer due at `now + 1`, but any other due at `now`.
 * So a later timer can run first, which left the loading overlay of angular-loading on screen. A delay of at least
 * 1 ms keeps the order that they were set, as a browser does. Remove the correction when Playwright keeps that order.
 */
export async function installClock(page: Page): Promise<void> {
  await page.clock.install();
  await page.addInitScript(() => {
    const fakeSetTimeout = window.setTimeout.bind(window);

    window.setTimeout = ((handler: TimerHandler, delay?: number, ...args: unknown[]) =>
      fakeSetTimeout(handler, Math.max(1, Number(delay) || 0), ...args)) as typeof window.setTimeout;
  });
}

/** Stops the clock, which until now ran in real time. Move it with `page.clock.runFor`. */
export async function pauseClock(page: Page): Promise<void> {
  // pauseAt cannot go back, so the time is a little ahead
  await page.clock.pauseAt(new Date(Date.now() + 1_000));
}
