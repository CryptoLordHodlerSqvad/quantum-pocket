import { test, expect } from './helpers/cards-test.js';
import {
  assembleInterferometerBench,
  openChapter11,
  playFromPrediction,
} from './helpers/ch11.js';
import { expectStage, screen } from './helpers/game.js';
import { expectFocusAboveBand, expectLayout } from './helpers/layout.js';
import {
  expectNoConsoleErrors,
  expectStaticFrame,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

test('chapter 11 reflows at 320 px with text at 200 % and keeps 44 px targets', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 320, height: 640 });
  await openChapter11(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="enthusiast"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.tap('.chapter-card[data-hypothesis="woottersZurek"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectLayout(page);

  await assembleInterferometerBench(page);
  await expectLayout(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectLayout(page);

  await playFromPrediction(page, 'enthusiast', 'shrinks');
  await expectStage(page, 'verdict');
  await page.tap('[data-count="3000"]');
  await expect.poll(async () => (await screen(page)).electrons).toBe(3000);
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#explore-angle-more');
  await page.tap('#explore-angle-more');
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expectLayout(page);
  expectNoConsoleErrors(errors);
});

test('chapter 11 keeps the focus above the action band and explore stays still', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 360, height: 640 });
  await openChapter11(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expectFocusAboveBand(page);

  await page.tap('.chapter-card[data-hypothesis="woottersZurek"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectFocusAboveBand(page);
  await assembleInterferometerBench(page);
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectFocusAboveBand(page);

  await playFromPrediction(page, 'researcher', 'shrinks');
  await expectStage(page, 'verdict');
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#explore-angle-more');
  await expectFocusAboveBand(page);
  await expectStaticFrame(page);
  expectNoConsoleErrors(errors);
});
