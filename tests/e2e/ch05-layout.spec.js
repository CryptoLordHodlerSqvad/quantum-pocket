import { test } from './helpers/cards-test.js';
import {
  assembleSilverBench,
  openChapter5,
  playFromPrediction,
} from './helpers/ch05.js';
import { expectStage } from './helpers/game.js';
import { expectFocusAboveBand, expectLayout } from './helpers/layout.js';
import {
  expectNoConsoleErrors,
  expectStaticFrame,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

test('chapter 5 reflows at 320 px with text at 200 % and keeps 44 px targets', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 320, height: 640 });
  await openChapter5(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="enthusiast"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.tap('.chapter-card[data-hypothesis="bohr"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectLayout(page);

  await assembleSilverBench(page);
  await expectLayout(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectLayout(page);

  await playFromPrediction(page, 'enthusiast', 'two');
  await expectStage(page, 'verdict');
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('[data-magnet="x"]');
  await page.tap('[data-magnet="z"]');
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expectLayout(page);
  expectNoConsoleErrors(errors);
});

test('chapter 5 keeps the focus above the action band and explore stays still', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 360, height: 640 });
  await openChapter5(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expectFocusAboveBand(page);

  await page.tap('.chapter-card[data-hypothesis="bohr"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleSilverBench(page);
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectFocusAboveBand(page);

  await playFromPrediction(page, 'researcher', 'two');
  await expectStage(page, 'verdict');
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('[data-magnet="x"]');
  await expectFocusAboveBand(page);
  await expectStaticFrame(page);
  expectNoConsoleErrors(errors);
});
