import { Browser } from '@playwright/test';
import { ApiSetup } from '../helpers/api';
import { openRoute } from '../helpers/draft-screen';
import { waitForNetworkIdleBounded } from '../helpers/network';
import { test } from '../helpers/test';
import { compareImages } from './compare';
import { CHANGED_PERCENT, ScreenImage } from './report';
import { NEW_CLIENT_URL, OLD_CLIENT_URL } from './clients';
import { SCREENS, ScreenState } from './screens';

/** The whole page of the screen on one client, as a viewer with no earlier visit sees it. */
async function capture(browser: Browser, api: ApiSetup, baseURL: string, screen: ScreenState): Promise<Buffer> {
  const context = await browser.newContext({ baseURL });

  try {
    if (screen.user) {
      await api.logInBrowser(context, screen.user);
    }

    const page = await context.newPage();
    await openRoute(page, screen.route, screen.loaded(page));
    await screen.step?.(page);
    await waitForNetworkIdleBounded(page);
    await page.evaluate(() => document.fonts.ready);

    return await page.screenshot({
      fullPage: true,
      animations: 'disabled',
      caret: 'hide',
      mask: screen.mask?.(page),
      // Not the default, which is the color of a changed pixel in the overlay
      maskColor: '#808080',
    });
  } finally {
    await context.close();
  }
}

// reporter.ts reads the attachments and the annotation
for (const { name, setup: setUpScreen } of SCREENS) {
  test(name, async ({ browser, page, setup }, testInfo) => {
    const screen = await setUpScreen(setup);

    if (screen.timeoutMs) {
      test.setTimeout(screen.timeoutMs);
    }
    const oldPng = await capture(browser, setup, OLD_CLIENT_URL, screen);
    const newPng = await capture(browser, setup, NEW_CLIENT_URL, screen);
    const { changedPercent, overlay } = await compareImages(page, oldPng, newPng);

    testInfo.annotations.push({ type: CHANGED_PERCENT, description: String(changedPercent) });

    const images: Record<ScreenImage, Buffer> = { old: oldPng, new: newPng, diff: overlay };

    for (const [attachment, body] of Object.entries(images)) {
      await testInfo.attach(attachment, { body, contentType: 'image/png' });
    }
  });
}
