import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { advance } from './helpers/explore.js';
import { screen, expectStage } from './helpers/game.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { openChapter10, playFromPrediction, reachPrediction } from './helpers/ch10.js';

const round2 = (value) => Number(value.toFixed(2));

test('prediction after a reload: the saved prediction is kept, the bench goes straight to nature', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);

  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice="flat"]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const lang = await page.evaluate(() => document.documentElement.lang);
  await expect(page.locator('#main-action')).toHaveText(chapterAction(uiTexts(lang), 'action.resume', 1900));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  expect((await screen(page)).prediction).toBe('flat');

  await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
  await expectStage(page, 'bench');
  const { prediction } = await screen(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'nature');
  expect((await screen(page)).prediction).toEqual(prediction);
  expectNoConsoleErrors(errors);
});

test('prediction outcome in chapter 10 at the researcher depth', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);

  await openChapter10(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await reachPrediction(page, 'local');
  for (let i = 0; i < 27; i++) await page.tap('#predict-more');
  await playFromPrediction(page, 'researcher', 'below');

  const state = await screen(page);
  const { outcome } = state.verdict;
  expect(outcome.kind).toBe('number');
  expect(outcome.measured).toBe(round2(state.estimate.S));
  expect(outcome.error).toBe(round2(state.estimate.error));
  expect(outcome.within).toBe(Math.abs(outcome.predicted - outcome.measured) <= outcome.error + 1e-9);
  await expect(page.locator('#chapter-outcome')).toBeVisible();
  expectNoConsoleErrors(errors);
});
