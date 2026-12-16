import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { assembleChamberBench, openChapter9, playFromPrediction } from './helpers/ch09.js';
import { expectStage, screen, waitForGame } from './helpers/game.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';

const DIRAC_PAGE = 'ch09/dirac-protons';
const PLATE_PAGE = 'ch09/millikan-plate';

function readTexts(lang) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch09.${lang}`) };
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

async function notebookFound(page) {
  return (await screen(page)).notebook.found;
}

async function enterSteps(page) {
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function startSteps(page) {
  await openChapter9(page);
  await enterSteps(page);
}

async function chooseReadings(page) {
  await page.tap('[data-value="1"]');
  await page.tap('[data-value="2"]');
}

async function passDirac(page) {
  await page.tap('#step-next');
  await expect.poll(() => stepId(page)).toBe('downward');
}

async function passDownward(page) {
  await chooseReadings(page);
  await page.tap('#step-next');
  await expect.poll(() => stepId(page)).toBe('plate');
}

async function expectFitsPhone(page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);
}

test('five steps in order', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expect.poll(() => stepId(page)).toBe('dirac');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch09.step.dirac.argument'));
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('downward');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#steps .chart')).toHaveCount(0);
  await expect(page.locator('[data-value="1"]')).toHaveText(texts['ch09.step.downward.option.1']);
  await expect(page.locator('[data-value="2"]')).toHaveText(texts['ch09.step.downward.option.2']);
  await page.tap('[data-value="1"]');
  await expect(page.locator('#step-holds')).toHaveText(explorerText(texts, 'ch09.step.downward.holds'));
  await expect(page.locator('[data-value="1"]')).toBeDisabled();
  await page.tap('[data-value="2"]');
  await expect(page.locator('#step-conclusion')).toHaveText(explorerText(texts, 'ch09.step.downward.holds'));
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('plate');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#step-ask')).toHaveText(texts['ch09.step.plate.ask']);
  await expect(page.locator('#steps .chart')).toBeVisible();
  await expect(page.locator('#steps .chart .chart-reference').first()).toBeAttached();
  await page.tap('[data-bet="no"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch09.step.bet.right']);
  await expect(page.locator('#step-conclusion')).toHaveText(explorerText(texts, 'ch09.step.plate.fails'));
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('photo');
  await expect(page.locator('#step-count')).toContainText('5');
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleChamberBench(page);
  await page.tap('#chapter-action');
  await playFromPrediction(page, 'explorer', 'positive');
  await expectStage(page, 'verdict');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('positron');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#step-argument')).not.toBeEmpty();
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expect(page.locator('#step-next')).toHaveText(texts['action.explore']);
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('notebook pages unlock at their steps', async ({ page }) => {
  await openChapter9(page);
  expect(await notebookFound(page)).not.toContain(DIRAC_PAGE);
  await enterSteps(page);

  await expect.poll(() => stepId(page)).toBe('dirac');
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('downward');
  expect(await notebookFound(page)).toContain(DIRAC_PAGE);
  await passDownward(page);

  expect(await notebookFound(page)).not.toContain(PLATE_PAGE);
  await page.tap('[data-bet="no"]');
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('photo');
  expect(await notebookFound(page)).toContain(PLATE_PAGE);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await expect.poll(() => stepId(page)).toBe('dirac');
  await passDirac(page);

  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('downward');
});

test('a step screen is accessible at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startSteps(page);

  await expect.poll(() => stepId(page)).toBe('dirac');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  await expectFitsPhone(page);
  await passDirac(page);
  await passDownward(page);

  await expect.poll(() => stepId(page)).toBe('plate');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  await expectFitsPhone(page);
});
