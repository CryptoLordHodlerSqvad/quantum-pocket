import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { assembleHydrogenBench, openChapter4, playFromPrediction } from './helpers/ch04.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';

const ORDER = ['balmer', 'spiral', 'bohr', 'helium', 'fowler', 'reducedMass'];
const FIFTH_LINE_PAGE = 'ch04/fifth-line';

function readTexts(lang) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch04.${lang}`) };
}

async function readTextsForPage(page) {
  const lang = (await page.evaluate(() => document.documentElement.lang)).slice(0, 2);
  return readTexts(lang);
}

function explorerText(texts, key) {
  const value = texts[key];
  return typeof value === 'string' ? value : value.explorer;
}

async function stepId(page) {
  return (await screen(page)).steps.id;
}

async function startSteps(page) {
  await openChapter4(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function playBalmer(page) {
  await page.tap('[data-bet="yes"]');
  await page.tap('#step-next');
}

async function playSpiral(page) {
  await page.tap('#step-next');
}

async function playBohr(page) {
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleHydrogenBench(page);
  await page.tap('#chapter-action');
  await playFromPrediction(page, 'explorer', 'lines');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function playYesBet(page) {
  await page.tap('[data-bet="yes"]');
  await page.tap('#step-next');
}

const PLAYS = {
  balmer: playBalmer,
  spiral: playSpiral,
  bohr: playBohr,
  helium: playYesBet,
  fowler: playYesBet,
};

async function playTo(page, id) {
  for (const step of ORDER.slice(0, ORDER.indexOf(id))) {
    await expect.poll(() => stepId(page)).toBe(step);
    await PLAYS[step](page);
  }
  await expect.poll(() => stepId(page)).toBe(id);
}

async function expectQuestionPlate(page, texts, law) {
  await expect(page.locator('#steps .chart-plate')).toHaveCount(1);
  await expect(page.locator('#steps .chart-plate .curve-hypothesis').first()).toBeAttached();
  await expect(page.locator('#steps .step-point')).toHaveCount(0);
  await expect(page.locator('#steps .legend-hypothesis')).toHaveText(texts[`ch04.step.curve.${law}`]);
  await expect(page.locator('.chapter-card')).toHaveCount(0);
}

test('six steps in order', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expect.poll(() => stepId(page)).toBe('balmer');
  await expect(page.locator('#step-count')).toContainText('6');
  await page.tap('[data-bet="yes"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch04.step.bet.right']);
  await expect(page.locator('#step-conclusion')).toHaveText(explorerText(texts, 'ch04.step.balmer.holds'));
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('spiral');
  await expect(page.locator('#step-count')).toContainText('6');
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch04.step.spiral.argument'));
  await expect(page.locator('[data-bet]')).toHaveCount(0);
  await expect(page.locator('.chart-plate')).toHaveCount(0);
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('bohr');
  await expect(page.locator('#step-count')).toContainText('6');
  await playBohr(page);

  await expect.poll(() => stepId(page)).toBe('helium');
  await expect(page.locator('#step-count')).toContainText('6');
  await page.tap('[data-bet="yes"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch04.step.bet.right']);
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('fowler');
  await expect(page.locator('#step-count')).toContainText('6');
  await page.tap('[data-bet="yes"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch04.step.bet.wrong']);
  await expect(page.locator('#step-conclusion')).toHaveText(explorerText(texts, 'ch04.step.fowler.fails'));
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('reducedMass');
  await expect(page.locator('#step-count')).toContainText('6');
  await page.tap('[data-bet="unknown"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch04.step.bet.watched']);
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expect(page.locator('#step-next')).toHaveText(texts['action.explore']);
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('the plate is drawn and nothing is revealed before the bet', async ({ page }) => {
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expect.poll(() => stepId(page)).toBe('balmer');
  await expectQuestionPlate(page, texts, 'balmer');
  await playBalmer(page);

  await expect.poll(() => stepId(page)).toBe('spiral');
  await playSpiral(page);
  await playBohr(page);

  await expect.poll(() => stepId(page)).toBe('helium');
  await expectQuestionPlate(page, texts, 'bohr');
  await playYesBet(page);

  await expect.poll(() => stepId(page)).toBe('fowler');
  await expectQuestionPlate(page, texts, 'rigid');
  const labels = await page.locator('#steps .chart-plate .chart-tick').allTextContents();
  expect(new Set(labels).size).toBeGreaterThanOrEqual(3);
});

test('the fifth-line page unlocks at the balmer step', async ({ page }) => {
  await startSteps(page);
  const found = async () => (await screen(page)).notebook.found;

  await expect.poll(() => stepId(page)).toBe('balmer');
  expect(await found()).not.toContain(FIFTH_LINE_PAGE);
  await playBalmer(page);

  await expect.poll(() => stepId(page)).toBe('spiral');
  expect(await found()).toContain(FIFTH_LINE_PAGE);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'helium');
  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('helium');
});

test('a step screen is accessible', async ({ page }) => {
  await startSteps(page);
  await expect.poll(() => stepId(page)).toBe('balmer');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);

  await playTo(page, 'spiral');
  await expect.poll(() => stepId(page)).toBe('spiral');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
});
