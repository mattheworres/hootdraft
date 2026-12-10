import { Page } from '@playwright/test';
import { compareImages } from '../screenshots/compare';
import { eachScreenImage, renderReport, ScreenResult } from '../screenshots/report';
import { expect, test } from '../helpers/test';

// These tests check the screenshot report tool. They are not inventory rows.

/** A white PNG of the given size. `dots` is the number of black pixels in its first row. */
async function png(page: Page, width: number, height: number, dots = 0): Promise<Buffer> {
  await page.setViewportSize({ width, height });
  await page.setContent(`<body style="margin:0;background:#fff">
    <div style="width:${dots}px;height:1px;background:#000"></div></body>`);

  return page.screenshot();
}

async function changedPercent(page: Page, first: Buffer, second: Buffer): Promise<number> {
  return (await compareImages(page, first, second)).changedPercent;
}

test.describe('compareImages', () => {
  test('identical images have no changed pixels', async ({ page }) => {
    const image = await png(page, 10, 10, 3);

    expect(await changedPercent(page, image, image)).toBe(0);
  });

  test('changedPercent is the share of the pixels that differ', async ({ page }) => {
    const plain = await png(page, 10, 10);
    const dotted = await png(page, 10, 10, 3);

    expect(await changedPercent(page, plain, dotted)).toBe(3);
  });

  test('a pixel that only one image has is a changed pixel', async ({ page }) => {
    const short = await png(page, 10, 10);
    const tall = await png(page, 10, 20);

    expect(await changedPercent(page, short, tall)).toBe(50);
  });

  test('when each image is larger along one side, only the pixels that both have can be unchanged', async ({
    page,
  }) => {
    const wide = await png(page, 20, 10);
    const tall = await png(page, 10, 20);

    expect(await changedPercent(page, wide, tall)).toBe(75);
  });
});

/** A captured screen with that share of changed pixels. The images are named after the screen. */
function captured(name: string, changedPercent: number): ScreenResult {
  return { name, changedPercent, images: eachScreenImage((image) => `${name}-${image}.png`) };
}

const screenHeadings = (page: Page) => page.getByRole('heading', { level: 2 });
const screenSection = (page: Page, name: string) => page.getByRole('region', { name });

test.describe('renderReport', () => {
  test('lists the screens by the largest difference first, each with its images and percentage', async ({ page }) => {
    await page.setContent(renderReport([captured('Login', 0), captured('Home', 12.5), captured('Board', 0.001)]));

    await expect(screenHeadings(page)).toHaveText(['Home 12.50%', 'Board <0.01%', 'Login 0.00%']);
    const home = screenSection(page, 'Home');
    await expect(home.getByRole('img', { name: 'Old client' })).toHaveAttribute('src', 'Home-old.png');
    await expect(home.getByRole('img', { name: 'New client' })).toHaveAttribute('src', 'Home-new.png');
    await expect(home.getByRole('img', { name: 'Difference' })).toHaveAttribute('src', 'Home-diff.png');
  });

  test('lists the screens that were not captured first, each with its error as text', async ({ page }) => {
    const notCaptured = (name: string): ScreenResult => ({ name, error: 'Timeout <body>' });
    await page.setContent(renderReport([captured('Home', 100), notCaptured('Trades'), notCaptured('Draft')]));

    await expect(screenHeadings(page)).toHaveText(['Trades Not captured', 'Draft Not captured', 'Home 100.00%']);
    await expect(screenSection(page, 'Trades')).toContainText('Timeout <body>');
  });
});
