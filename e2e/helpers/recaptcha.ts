import { expect, Page } from '@playwright/test';

// The reCAPTCHA box is a Google iframe, which takes no data-testid. Its title is its accessible name.
export function recaptchaCheckbox(page: Page) {
  return page
    .getByTitle('reCAPTCHA', { exact: true })
    .contentFrame()
    .getByRole('checkbox', { name: "I'm not a robot" });
}

/**
 * Opens a screen that shows the reCAPTCHA box. The widget loads from Google, and the `load` event waits for it, so a
 * slow connection to Google would time out the navigation of a test that does not use the box. The expects that follow
 * wait for what they need.
 */
export async function gotoRecaptchaScreen(page: Page, route: string): Promise<void> {
  await page.goto(route, { waitUntil: 'domcontentloaded' });
}

/**
 * The E2E stack uses Google's public test keys, so the checkbox passes without a challenge.
 * A click while the widget is still loading does nothing, so the click and the check are retried together.
 */
export async function completeRecaptcha(page: Page): Promise<void> {
  const checkbox = recaptchaCheckbox(page);

  await expect(async () => {
    // A slow check can land after the 3s wait; clicking it again could find the box disabled
    if (await checkbox.isChecked()) return;

    await expect(checkbox).toBeEnabled();
    await checkbox.click();
    await expect(checkbox).toBeChecked({ timeout: 3000 });
  }).toPass({ timeout: 20_000 });
}
