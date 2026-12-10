import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { FullConfig, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import { CHANGED_PERCENT, eachScreenImage, renderReport, ScreenResult, ScreenImage } from './report';

const REPORT_DIR = path.join(__dirname, '..', 'screenshot-report');

/** Writes the screenshot report: one page and its images, from the results of capture.spec.ts. */
export default class ScreenshotReporter implements Reporter {
  private readonly screens: ScreenResult[] = [];

  /** The screens of this run that have no result yet. */
  private readonly pending = new Set<string>();

  onBegin(_config: FullConfig, suite: Suite): void {
    suite.allTests().forEach((test) => this.pending.add(test.title));
    rmSync(REPORT_DIR, { recursive: true, force: true });
    mkdirSync(path.join(REPORT_DIR, 'images'), { recursive: true });
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const name = test.title;
    this.pending.delete(name);

    if (result.status !== 'passed') {
      const error = stripVTControlCharacters(result.error?.message ?? result.status);
      this.screens.push({ name, error });

      return;
    }

    const changedPercent = Number(result.annotations.find(({ type }) => type === CHANGED_PERCENT)?.description);
    const save = (side: ScreenImage) => {
      const file = `images/${this.screens.length}-${side}.png`;
      writeFileSync(path.join(REPORT_DIR, file), result.attachments.find((item) => item.name === side)!.body!);

      return file;
    };

    this.screens.push({ name, changedPercent, images: eachScreenImage(save) });
  }

  onEnd(): void {
    // A run that stops early must not look like a report of fewer screens
    for (const name of this.pending) {
      this.screens.push({ name, error: 'The run stopped before this screen.' });
    }

    const page = path.join(REPORT_DIR, 'index.html');
    writeFileSync(page, renderReport(this.screens));
    console.log(`Screenshot report: ${page}`);
  }
}
