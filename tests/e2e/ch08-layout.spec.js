import { test, expect } from './helpers/cards-test.js';
import { expectFocusAboveBand, expectLayout } from './helpers/layout.js';
import { assembleOrbitalBench, openChapter8, playFromPrediction } from './helpers/ch08.js';
import { expectStage, screen } from './helpers/game.js';
import {
  expectNoConsoleErrors,
  expectStaticFrame,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

async function openHypotheses(page, depth) {
  await openChapter8(page);
  await setTextScale(page, 2);
  await page.tap(`[data-depth="${depth}"]`);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function reachPredict(page, depth) {
  await openHypotheses(page, depth);
  await page.tap('.chapter-card[data-hypothesis="dots"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectLayout(page);

  await assembleOrbitalBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
}

test('chapter 8 reflows at 320 px with text at 200 % and keeps 44 px targets', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 320, height: 640 });
  await reachPredict(page, 'explorer');
  await expect(page.locator('.chapter-choice.choice-text[data-choice="unknown"]')).toBeVisible();
  await expectLayout(page);

  await playFromPrediction(page, 'explorer', 'dots');
  await expectStage(page, 'verdict');
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#explore-n-more');
  await page.tap('#explore-l-more');
  await page.tap('#explore-slice');
  await expect.poll(async () => {
    const { n, l, slice } = (await screen(page)).explore;
    return { n, l, slice };
  }).toEqual({ n: 2, l: 1, slice: true });
  await expectLayout(page);
  expectNoConsoleErrors(errors);
});

test('chapter 8 predict at enthusiast depth reflows at 320 px with text at 200 %', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 320, height: 640 });
  await reachPredict(page, 'enthusiast');
  await expectLayout(page);
  expectNoConsoleErrors(errors);
});

test('chapter 8 keeps the focus above the action band and explore stays still', async ({ page }) => {
  test.setTimeout(240000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 360, height: 640 });
  await openHypotheses(page, 'explorer');
  await expectFocusAboveBand(page);

  await page.tap('.chapter-card[data-hypothesis="dots"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectFocusAboveBand(page);

  await assembleOrbitalBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectFocusAboveBand(page);

  await playFromPrediction(page, 'explorer', 'dots');
  await expectStage(page, 'verdict');
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await expectFocusAboveBand(page);
  await expect.poll(async () => {
    const { points, total } = (await screen(page)).explore;
    return points === total;
  }, { timeout: 200000 }).toBe(true);
  await expectStaticFrame(page);
  expectNoConsoleErrors(errors);
});
