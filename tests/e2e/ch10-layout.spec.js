import { test, expect } from './helpers/cards-test.js';
import { advance } from './helpers/explore.js';
import {
  assembleBellBench,
  openChapter10,
  predictWith,
  reachPrediction,
} from './helpers/ch10.js';
import { expectStage, screen } from './helpers/game.js';
import { expectFocusAboveBand, expectLayout } from './helpers/layout.js';
import {
  expectNoConsoleErrors,
  expectStaticFrame,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

test('chapter 10 reflows at 320 px with text at 200 % and keeps 44 px targets', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 320, height: 640 });
  await openChapter10(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="enthusiast"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.tap('.chapter-card[data-hypothesis="quantum"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectLayout(page);

  await assembleBellBench(page);
  await expectLayout(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectLayout(page);

  await predictWith(page, 'enthusiast', 'above');
  await expectStage(page, 'nature');
  await advance(page, 4510);
  expect((await screen(page)).pairs).toBe(10);
  await expectLayout(page);

  await advance(page, 6560);
  await advance(page, 700);
  await expectStage(page, 'verdict');
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#explore-right-less');
  await page.tap('#explore-left-more');
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expectLayout(page);
  expectNoConsoleErrors(errors);
});

test('chapter 10 keeps the focus above the action band and explore stays still', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 360, height: 640 });
  await openChapter10(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expectFocusAboveBand(page);

  await page.tap('.chapter-card[data-hypothesis="quantum"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectFocusAboveBand(page);
  await assembleBellBench(page);
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectFocusAboveBand(page);

  await predictWith(page, 'researcher', 'above');
  await expectStage(page, 'nature');
  await advance(page, 4510);
  await advance(page, 6560);
  await advance(page, 700);
  await expectStage(page, 'verdict');
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#explore-right-less');
  await expectFocusAboveBand(page);
  await expectStaticFrame(page);
  expectNoConsoleErrors(errors);
});
