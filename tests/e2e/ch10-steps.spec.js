import { test, expect } from '@playwright/test';
import {
  expectNoConsoleErrors,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { expectStage, waitForGame } from './helpers/game.js';
import {
  betFreedman,
  betHolt,
  expectFitsWidth,
  expectFreedmanAsk,
  expectHoltAsk,
  expectNoOutcome,
  expectPhoneFit,
  expectScene,
  playBench,
  playFreedman,
  playHolt,
  playRepeats,
  playTo,
  readTexts,
  startSteps,
  stepId,
} from './helpers/ch10-steps.js';

const SCENES = ['epr', 'wuShaknov', 'bell'];

test('eight steps in order', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTexts(page);

  for (const id of SCENES) {
    await expectScene(page, texts, id);
    if (id === 'wuShaknov') {
      await page.tap('#step-today');
      await expect(page.locator('#step-today-text')).toBeVisible();
      await expect(page.locator('#step-today-text')).not.toBeEmpty();
    }
    await page.tap('#step-next');
  }

  await playFreedman(page, texts);
  await playHolt(page, texts);
  await playRepeats(page, texts);
  await playBench(page, texts);

  await expectScene(page, texts, 'switches');
  await expect(page.locator('#step-argument')).not.toBeEmpty();
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expect(page.locator('#step-next')).toHaveText(texts['action.explore']);
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('nothing on the step screens names the outcome', async ({ page }) => {
  await startSteps(page);
  const texts = await readTexts(page);

  for (const id of SCENES) {
    await expectScene(page, texts, id);
    await expectNoOutcome(page, texts);
    await page.tap('#step-next');
  }

  await expectFreedmanAsk(page, texts);
  await expectNoOutcome(page, texts);
  await playFreedman(page, texts);
  await expectHoltAsk(page, texts);
  await expectNoOutcome(page, texts);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'holtPipkin');
  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('holtPipkin');
});

test('the step screens fit a 360 px phone', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 360, height: 640 });
  await startSteps(page);
  const texts = await readTexts(page);

  for (const id of SCENES) {
    await expect.poll(() => stepId(page)).toBe(id);
    await expectPhoneFit(page);
    await page.tap('#step-next');
  }

  await expectFreedmanAsk(page, texts);
  await expectPhoneFit(page);
  await betFreedman(page, texts);
  await expectPhoneFit(page);
  await page.tap('#step-today');
  await page.tap('#step-next');

  await expectHoltAsk(page, texts);
  await betHolt(page, texts);
  await expectPhoneFit(page);
});

test('the freedmanClauser chart fits a 390 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await startSteps(page);
  await playTo(page, 'freedmanClauser');
  await expectFreedmanAsk(page, await readTexts(page));
  await expectFitsWidth(page);
  const chart = await page.locator('#steps .chart').boundingBox();
  expect(chart.width).toBeLessThanOrEqual(page.viewportSize().width);
});
