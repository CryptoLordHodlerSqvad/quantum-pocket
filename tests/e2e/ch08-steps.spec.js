import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { assembleOrbitalBench, openChapter8, playFromPrediction } from './helpers/ch08.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, expectTargetsAtLeast, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';

const ORDER = ['bohr', 'levels', 'oscillator', 'lorentz', 'born', 'bench', 'momentum'];
const OUTCOME_KEYS = ['ch08.wonder', 'ch08.then.dots', 'ch08.anecdote.footnote', 'ch08.step.lorentz.fails', 'ch08.step.born.argument'];
const POINT_TIMEOUT = 20000;

async function readTexts(page) {
  const lang = (await page.evaluate(() => document.documentElement.lang)).slice(0, 2);
  const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch08.${lang}`) };
}

function explorerText(texts, key) {
  const value = texts[key];
  return typeof value === 'string' ? value : value.explorer;
}

async function startSteps(page) {
  await openChapter8(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function expectStepAt(page, index) {
  await expect.poll(async () => (await screen(page)).steps.id).toBe(ORDER[index]);
  await expect(page.locator('#step-count')).toContainText('7');
}

async function playBet(page, bet, points) {
  await page.tap(`[data-bet="${bet}"]`);
  await expect(page.locator('#steps .step-point')).toHaveCount(points, { timeout: POINT_TIMEOUT });
}

async function playToOscillator(page) {
  await startSteps(page);
  await expectStepAt(page, 0);
  await page.tap('#step-next');
  await expectStepAt(page, 1);
  await playBet(page, 'yes', 12);
  await page.tap('#step-next');
  await expectStepAt(page, 2);
}

async function playToLorentz(page) {
  await playToOscillator(page);
  await playBet(page, 'no', 24);
  await page.tap('#step-next');
  await expectStepAt(page, 3);
}

async function expectNoOutcome(page, texts) {
  const shown = await page.locator('#steps').textContent();
  for (const key of OUTCOME_KEYS) expect(shown).not.toContain(explorerText(texts, key));
}

async function expectPhoneReady(page, width) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(width);
  await expectTargetsAtLeast(page);
  await expectNoAxeViolations(page);
}

test('seven steps in order', async ({ page }) => {
  test.setTimeout(240000);
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTexts(page);

  await expectStepAt(page, 0);
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch08.step.bohr.argument'));
  await expect(page.locator('[data-bet]')).toHaveCount(0);
  await page.tap('#step-next');

  await expectStepAt(page, 1);
  await expect(page.locator('#step-ask')).toHaveText(texts['ch08.step.levels.ask']);
  await expect(page.locator('#steps .chart')).toHaveCount(1);
  await expect(page.locator('#steps .chart .curve-hypothesis')).toHaveCount(1);
  await expect(page.locator('#steps .step-point')).toHaveCount(0);
  await expect(page.locator('#steps .legend-hypothesis')).toHaveText(texts['ch08.step.curve.schrodinger']);
  await page.tap('[data-bet="yes"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch08.step.bet.right']);
  await expect(page.locator('#steps .step-point')).toHaveCount(12, { timeout: POINT_TIMEOUT });
  await page.tap('#step-next');

  await expectStepAt(page, 2);
  await expect(page.locator('#steps .legend-hypothesis')).toHaveText(texts['ch08.step.curve.compact']);
  await expect(page.locator('#steps .step-point')).toHaveCount(0);
  await page.tap('[data-bet="no"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch08.step.bet.wrong']);
  await expect(page.locator('#steps .step-point')).toHaveCount(24, { timeout: POINT_TIMEOUT });
  await expect(page.locator('#step-conclusion')).toHaveText(explorerText(texts, 'ch08.step.oscillator.holds'));
  await page.tap('#step-next');

  await expectStepAt(page, 3);
  await page.tap('[data-bet="unknown"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch08.step.bet.watched']);
  await expect(page.locator('#steps .step-point')).toHaveCount(24, { timeout: POINT_TIMEOUT });
  await expect(page.locator('#step-conclusion')).toHaveText(explorerText(texts, 'ch08.step.lorentz.fails'));
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expect(page.locator('#step-today-text')).not.toBeEmpty();
  await page.tap('#step-next');

  await expectStepAt(page, 4);
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch08.step.born.argument'));
  await page.tap('#step-next');

  await expectStepAt(page, 5);
  await expect(page.locator('#step-go')).toHaveText(texts['ch08.step.bench.go']);
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  if (!(await screen(page)).bench.ready) await assembleOrbitalBench(page);
  await page.tap('#chapter-action');
  await playFromPrediction(page, 'explorer', 'dots');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await expectStepAt(page, 6);
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch08.step.momentum.argument'));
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

  await expectStepAt(page, 0);
  await expectNoOutcome(page, texts);
  await page.tap('#step-next');

  await expectStepAt(page, 1);
  await expectNoOutcome(page, texts);
  await playBet(page, 'yes', 12);
  await page.tap('#step-next');

  await expectStepAt(page, 2);
  await expectNoOutcome(page, texts);
  await playBet(page, 'yes', 24);
  await page.tap('#step-next');

  await expectStepAt(page, 3);
  await expectNoOutcome(page, texts);
});

test('a reload keeps the step', async ({ page }) => {
  await playToOscillator(page);

  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expectStepAt(page, 2);
});

test('the step screens fit a 360 px phone', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 360, height: 640 });
  await startSteps(page);

  await expectStepAt(page, 0);
  await expectPhoneReady(page, 360);
  await page.tap('#step-next');

  await expectStepAt(page, 1);
  await expectPhoneReady(page, 360);
  await playBet(page, 'yes', 12);
  await page.tap('#step-next');

  await expectStepAt(page, 2);
  await playBet(page, 'no', 24);
  await page.tap('#step-next');

  await expectStepAt(page, 3);
  await playBet(page, 'unknown', 24);
  await expectPhoneReady(page, 360);
});

test('the lorentz screen fits a 390 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await playToLorentz(page);

  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(390);
  const chart = await page.locator('#steps .chart').boundingBox();
  expect(chart.width).toBeLessThanOrEqual(390);
});
