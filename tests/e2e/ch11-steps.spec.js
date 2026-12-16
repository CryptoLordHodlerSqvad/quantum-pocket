import { test, expect } from '@playwright/test';
import {
  expectNoConsoleErrors,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { expectStage, waitForGame } from './helpers/game.js';
import {
  explorerText,
  expectBetAsk,
  expectCascade,
  expectFitScreen,
  expectFitsWidth,
  expectNoOutcome,
  expectSevenSteps,
  playBet,
  playBench,
  playTo,
  readTextsForPage,
  startSteps,
  stepId,
} from './helpers/ch11-steps.js';

test('seven steps in order', async ({ page }) => {
  test.setTimeout(240000);
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expectBetAsk(page, texts, 'taylor');
  await playBet(page, texts, 'taylor');
  await playBet(page, texts, 'hbt');
  await expectCascade(page, texts);
  await page.tap('#step-next');
  await playBet(page, texts, 'orsay');
  await playBet(page, texts, 'fringes');
  await playBench(page, texts);

  await expect.poll(() => stepId(page)).toBe('duality');
  await expectSevenSteps(page);
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch11.step.duality.argument'));
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expect(page.locator('#step-next')).toHaveText(texts['action.explore']);
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('nothing on the step screens names the outcome', async ({ page }) => {
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expectBetAsk(page, texts, 'taylor');
  await expectNoOutcome(page, texts);
  await playBet(page, texts, 'taylor');
  await expectBetAsk(page, texts, 'hbt');
  await expectNoOutcome(page, texts);
  await playBet(page, texts, 'hbt');
  await expectCascade(page, texts);
  await expectNoOutcome(page, texts, 'ch11.step.cascade.argument');
  await page.tap('#step-next');
  await expectBetAsk(page, texts, 'orsay');
  await expectNoOutcome(page, texts);
  await playBet(page, texts, 'orsay');
  await expectBetAsk(page, texts, 'fringes');
  await expectNoOutcome(page, texts);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'cascade');
  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('cascade');
});

test('the step screens fit a 360 px phone', async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 360, height: 640 });
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expectBetAsk(page, texts, 'taylor');
  await expectFitScreen(page);
  await playBet(page, texts, 'taylor');
  await expectBetAsk(page, texts, 'hbt');
  await expectFitScreen(page);
  await playBet(page, texts, 'hbt');
  await expectCascade(page, texts);
  await expectFitScreen(page);
  await page.tap('#step-next');
  await expectBetAsk(page, texts, 'orsay');
  await expectFitScreen(page);
  await playBet(page, texts, 'orsay');
  await expectBetAsk(page, texts, 'fringes');
  await expectFitScreen(page);
});

test('the orsay screen fits a 390 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await startSteps(page);
  await playTo(page, 'orsay');

  await expectBetAsk(page, await readTextsForPage(page), 'orsay');
  await expectFitsWidth(page);
  const chart = await page.locator('#steps .chart').boundingBox();
  expect(chart.width).toBeLessThanOrEqual(page.viewportSize().width);
});
