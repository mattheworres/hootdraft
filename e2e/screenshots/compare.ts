import { Page } from '@playwright/test';

export interface Comparison {
  /** The share of changed pixels, from 0 to 100. */
  changedPercent: number;
  /** A PNG: the new image, faded, with each changed pixel in magenta. */
  overlay: Buffer;
}

/**
 * Compares two PNG images pixel by pixel. The images can differ in size: each pixel outside the area that both
 * cover is a changed pixel. The comparison runs on a canvas in `page`, so the tool needs no image package.
 */
export async function compareImages(page: Page, oldPng: Buffer, newPng: Buffer): Promise<Comparison> {
  const dataUrl = (image: Buffer) => `data:image/png;base64,${image.toString('base64')}`;

  const { changedPercent, overlayUrl } = await page.evaluate(
    async ([oldUrl, newUrl]) => {
      const load = async (url: string) => {
        const image = new Image();
        image.src = url;
        await image.decode();

        return image;
      };
      const [before, after] = await Promise.all([load(oldUrl), load(newUrl)]);
      const width = Math.max(before.width, after.width);
      const height = Math.max(before.height, after.height);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      const sharedWidth = Math.min(before.width, after.width);
      const sharedHeight = Math.min(before.height, after.height);
      // A corner that neither image reaches is transparent on both sides, so equal pixels do not prove it unchanged
      const inBoth = (i: number) => i % width < sharedWidth && Math.floor(i / width) < sharedHeight;
      const pixelsOf = (image: HTMLImageElement) => {
        context.clearRect(0, 0, width, height);
        context.drawImage(image, 0, 0);

        return context.getImageData(0, 0, width, height);
      };
      const oldPixels = new Uint32Array(pixelsOf(before).data.buffer);
      const overlay = pixelsOf(after);
      const newPixels = new Uint32Array(overlay.data.buffer);
      let changed = 0;

      for (let i = 0; i < newPixels.length; i++) {
        if (!inBoth(i) || oldPixels[i] !== newPixels[i]) {
          changed++;
          overlay.data.set([255, 0, 255, 255], i * 4);
        } else {
          overlay.data[i * 4 + 3] = 64;
        }
      }

      context.putImageData(overlay, 0, 0);

      return { changedPercent: (changed * 100) / (width * height), overlayUrl: canvas.toDataURL('image/png') };
    },
    [dataUrl(oldPng), dataUrl(newPng)],
  );

  return { changedPercent, overlay: Buffer.from(overlayUrl.split(',')[1], 'base64') };
}
