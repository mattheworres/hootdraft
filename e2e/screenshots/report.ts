/** The three images of a screen. */
export const SCREEN_IMAGES = ['old', 'new', 'diff'] as const;

export type ScreenImage = (typeof SCREEN_IMAGES)[number];

/** A value for each image of a screen. */
export function eachScreenImage<T>(value: (image: ScreenImage) => T): Record<ScreenImage, T> {
  return Object.fromEntries(SCREEN_IMAGES.map((image) => [image, value(image)])) as Record<ScreenImage, T>;
}

/** The annotation that carries the percentage from the capture to the reporter. */
export const CHANGED_PERCENT = 'changedPercent';

/** One screen of the report: the comparison of its two captures, or why there is none. */
export type ScreenResult =
  { name: string; changedPercent: number; images: Record<ScreenImage, string> } | { name: string; error: string };

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (character) => ENTITIES[character]);

// A screen with no comparison needs the reviewer most, so it sorts above each percentage.
// Not Infinity: two failed screens would compare as Infinity - Infinity, which is NaN.
const rank = (result: ScreenResult) => ('error' in result ? Number.MAX_VALUE : result.changedPercent);

function percentText(percent: number): string {
  return percent > 0 && percent < 0.01 ? '<0.01%' : `${percent.toFixed(2)}%`;
}

function figure(src: string, label: string): string {
  return `<figure><figcaption>${label}</figcaption><a href="${escapeHtml(src)}"><img src="${escapeHtml(src)}" alt="${label}"></a></figure>`;
}

function section(result: ScreenResult): string {
  const name = escapeHtml(result.name);
  const [summary, body] =
    'error' in result
      ? ['Not captured', `<pre>${escapeHtml(result.error)}</pre>`]
      : [
          percentText(result.changedPercent),
          `<div class="images">${figure(result.images.old, 'Old client')}${figure(result.images.new, 'New client')}${figure(result.images.diff, 'Difference')}</div>`,
        ];

  return `<section aria-label="${name}"><h2>${name} <span>${escapeHtml(summary)}</span></h2>${body}</section>`;
}

/** The static page of the report, with the largest difference first. Image paths are relative to the page. */
export function renderReport(results: ScreenResult[]): string {
  const sections = [...results].sort((a, b) => rank(b) - rank(a)).map(section);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Screenshot report</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 2rem; }
  h2 span { font-weight: normal; margin-left: 1rem; }
  .images { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; align-items: start; }
  figure { margin: 0; }
  img { width: 100%; border: 1px solid #999; }
  pre { white-space: pre-wrap; }
</style>
</head>
<body>
<h1>Screenshot report</h1>
${sections.join('\n')}
</body>
</html>
`;
}
