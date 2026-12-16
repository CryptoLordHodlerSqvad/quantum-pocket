import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { assembleComptonBench, openChapter6, playFromPrediction } from './helpers/ch06.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';

const FLUORESCENCE = 'ch06/fluorescence';
const DUANE_PAGES = ['ch06/duane', 'ch06/debate', 'ch06/coincidences'];

function readTexts(lang) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch06.${lang}`) };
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

async function startSteps(page) {
  await openChapter6(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function expectFitsPhone(page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);
}

async function playSpectrum(page) {
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleComptonBench(page);
  await page.tap('#chapter-action');
  await playFromPrediction(page, 'explorer', 'longer');
  await expectStage(page, 'verdict');
  expect((await screen(page)).verdict.holds).toBe(true);
  await expect(page.locator('#ch06-angles-box')).toHaveCount(0);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

test('five steps in order', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expect.poll(() => stepId(page)).toBe('barkla');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch06.step.barkla.argument'));
  await expect(page.locator('[data-value]')).toHaveCount(0);
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('gamma');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#step-argument')).toBeVisible();
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('spectrum');
  await expect(page.locator('#step-count')).toContainText('5');
  await playSpectrum(page);

  await expect.poll(() => stepId(page)).toBe('angles');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#steps .chart')).toHaveCount(0);
  for (const angle of [45, 90, 135]) {
    await page.tap(`[data-value="${angle}"]`);
  }
  await expect(page.locator('#step-conclusion')).toHaveText(texts['ch06.step.angles.holds']);
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('duane');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#step-ask')).toHaveText(texts['ch06.step.duane.ask']);
  await expect(page.locator('#steps .chart')).toHaveCount(0);

  await page.tap('[data-value="90"]');
  await expect(page.locator('#step-holds')).toHaveText(texts['ch06.step.duane.holds']);
  await expect(page.locator('[data-value="90"]')).toBeDisabled();

  await page.tap('[data-value="135"]');
  await expect(page.locator('#step-conclusion')).toHaveText(explorerText(texts, 'ch06.step.duane.fails'));
  await expect(page.locator('#steps .legend-hypothesis')).toHaveText(texts['ch06.step.curve.tertiary']);

  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expect(page.locator('#step-next')).toHaveText(texts['action.explore']);
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('notebook pages unlock at their steps', async ({ page }) => {
  test.setTimeout(180000);
  await startSteps(page);

  await expect.poll(() => stepId(page)).toBe('barkla');
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('gamma');
  expect(await notebookFound(page)).not.toContain(FLUORESCENCE);
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('spectrum');
  expect(await notebookFound(page)).toContain(FLUORESCENCE);
  await playSpectrum(page);

  await expect.poll(() => stepId(page)).toBe('angles');
  for (const angle of [45, 90, 135]) {
    await page.tap(`[data-value="${angle}"]`);
  }
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('duane');
  for (const id of DUANE_PAGES) expect(await notebookFound(page)).not.toContain(id);
  await page.tap('[data-value="90"]');
  await page.tap('[data-value="135"]');
  await page.tap('#step-next');

  await expectStage(page, 'explore');
  for (const id of DUANE_PAGES) expect(await notebookFound(page)).toContain(id);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await expect.poll(() => stepId(page)).toBe('barkla');
  await page.tap('#step-next');
  await expect.poll(() => stepId(page)).toBe('gamma');

  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('gamma');
});

test('a step screen is accessible at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startSteps(page);

  await expect.poll(() => stepId(page)).toBe('barkla');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  await expectFitsPhone(page);
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('gamma');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  await expectFitsPhone(page);
});
