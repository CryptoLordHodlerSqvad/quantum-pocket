import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen, waitForGame } from './helpers/game.js';
import {
  GAS_PAGE,
  HABICHT_PAGE,
  PLAYS,
  enter,
  expectCopy,
  explorerText,
  expectQuestionChart,
  playBench,
  playBet,
  playScene,
  playTo,
  readTexts,
  startSteps,
} from './helpers/ch02.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';

test('nine steps in order', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTexts(page);

  for (const id of ['hertz', 'hallwachs']) {
    await enter(page, id);
    await expectCopy(page.locator('#step-argument'), explorerText(texts, `ch02.step.${id}.argument`));
    await expect(page.locator('[data-bet]')).toHaveCount(0);
    await expect(page.locator('.chart-photo')).toHaveCount(0);
    await playScene(page);
  }

  await enter(page, 'lenard');
  await page.tap('[data-bet="no"]');
  await expectCopy(page.locator('#step-bet-line'), texts['ch02.step.bet.right']);
  await expect(page.locator('#step-conclusion')).toBeVisible();
  await page.tap('#step-next');

  await enter(page, 'einstein');
  await playScene(page);

  await enter(page, 'ladenburg');
  await page.tap('[data-bet="yes"]');
  await expectCopy(page.locator('#step-bet-line'), texts['ch02.step.bet.right']);
  await expectCopy(page.locator('#step-conclusion'), explorerText(texts, 'ch02.step.ladenburg.holds'));
  await page.tap('#step-next');

  await enter(page, 'ioffe');
  await expect(page.locator('.step-series')).toHaveCount(1);
  await page.tap('[data-bet="yes"]');
  await expectCopy(page.locator('#step-bet-line'), texts['ch02.step.bet.right']);
  await expectCopy(page.locator('#step-conclusion'), explorerText(texts, 'ch02.step.ioffe.holds'));
  await page.tap('#step-next');

  await enter(page, 'bench');
  await playBench(page);

  await enter(page, 'millikan');
  await page.tap('[data-bet="unknown"]');
  await expectCopy(page.locator('#step-bet-line'), texts['ch02.step.bet.watched']);
  await expect(page.locator('#step-conclusion')).toBeVisible();
  await page.tap('#step-next');

  await enter(page, 'line');
  await page.tap('[data-bet="no"]');
  await expectCopy(page.locator('#step-bet-line'), texts['ch02.step.bet.wrong']);
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expectCopy(page.locator('#step-next'), texts['action.explore']);
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('the chart and the law are drawn and no point before the bet', async ({ page }) => {
  await startSteps(page);
  const texts = await readTexts(page);
  const points = page.locator('#steps .step-point');

  await playTo(page, 'lenard');
  const lenardChart = await expectQuestionChart(page, texts, 'classical');
  await expectCopy(lenardChart, texts['ch02.step.axisIntensity'], { contains: true });
  await page.tap('[data-bet="no"]');
  await expect(points).toHaveCount(3);
  await page.tap('#step-next');

  await enter(page, 'einstein');
  await PLAYS.einstein(page);
  await enter(page, 'ladenburg');
  const ladenburgChart = await expectQuestionChart(page, texts, 'ladenburg');
  await expectCopy(ladenburgChart, texts['ch02.axisX'], { contains: true });
  await page.tap('[data-bet="yes"]');
  await expect(points).toHaveCount(5);
  await page.tap('#step-next');

  await enter(page, 'ioffe');
  await PLAYS.ioffe(page);
  await enter(page, 'bench');
  await PLAYS.bench(page);

  await enter(page, 'millikan');
  await expectQuestionChart(page, texts, 'ladenburg');
  await page.tap('[data-bet="unknown"]');
  await expect(points).toHaveCount(6);
});

test('notebook pages unlock at their steps', async ({ page }) => {
  await startSteps(page);
  const found = async () => (await screen(page)).notebook.found;

  await playTo(page, 'einstein');
  expect(await found()).not.toContain(HABICHT_PAGE);
  await playScene(page);
  await expect.poll(found).toContain(HABICHT_PAGE);

  await enter(page, 'ladenburg');
  await PLAYS.ladenburg(page);
  await PLAYS.ioffe(page);
  await enter(page, 'bench');
  expect(await found()).not.toContain(GAS_PAGE);
  await playBench(page);
  await expect.poll(found).toContain(GAS_PAGE);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'ladenburg');
  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await enter(page, 'ladenburg');
});

test('a step screen is accessible', async ({ page }) => {
  await startSteps(page);
  await enter(page, 'hertz');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);

  await playTo(page, 'lenard');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
});
