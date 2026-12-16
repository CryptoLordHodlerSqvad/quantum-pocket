import { test, expect } from './helpers/cards-test.js';
import {
  assembleChamberBench,
  openChapter9,
  playFromPrediction,
} from './helpers/ch09.js';
import { expectStage, screen } from './helpers/game.js';
import { expectFocusAboveBand, expectLayout } from './helpers/layout.js';
import {
  expectNoConsoleErrors,
  expectStaticFrame,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

test('chapter 9 reflows at 320 px with text at 200 % and keeps 44 px targets', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 320, height: 640 });
  await openChapter9(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="enthusiast"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.tap('.chapter-card[data-hypothesis="positive"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectLayout(page);

  await assembleChamberBench(page);
  await expectLayout(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectLayout(page);

  await playFromPrediction(page, 'enthusiast', null);
  await expectStage(page, 'verdict');
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('[data-particle="proton"]');
  await page.tap('#explore-field-less');
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expectLayout(page);
  expectNoConsoleErrors(errors);
});

test('chapter 9 keeps the focus above the action band and explore stays still', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 360, height: 640 });
  await openChapter9(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expectFocusAboveBand(page);

  await page.tap('.chapter-card[data-hypothesis="positive"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectFocusAboveBand(page);
  await assembleChamberBench(page);
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectFocusAboveBand(page);

  await playFromPrediction(page, 'researcher', null);
  await expectStage(page, 'verdict');
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#explore-momentum-more');
  await expectFocusAboveBand(page);
  await expectStaticFrame(page);
  expectNoConsoleErrors(errors);
});
