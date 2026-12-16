import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';

const ORDER = ['paschen', 'lummerPringsheim', 'rubensKurlbaum', 'rayleigh', 'planck'];
const WIEN_PAGE = 'ch01/beckmann';
const LATE_PAGES = ['ch01/same-session', 'ch01/wien-necessary'];

function readTexts(lang) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch01.${lang}`) };
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function stepId(page) {
  return (await screen(page)).steps.id;
}

async function startSteps(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function playPaschen(page) {
  await page.tap('[data-bet="yes"]');
  await page.tap('#step-next');
}

async function playLummerPringsheim(page) {
  await page.tap('[data-value="0.0000012"]');
  await expect(page.locator('#step-next')).toHaveCount(0);
  await expect(page.locator('[data-value="0.0000012"]')).toBeDisabled();
  await page.tap('[data-value="0.0000123"]');
  await page.tap('#step-next');
}

async function playRubensKurlbaum(page) {
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  if (!(await screen(page)).bench.ready) {
    await page.tap('[data-instrument="cavity"]');
    await page.tap('[data-slot="source"]');
    await page.tap('[data-instrument="thermopile"]');
    await page.tap('[data-slot="detector"]');
  }
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  expect((await screen(page)).steps.id).toBe('rubensKurlbaum');
  expect((await screen(page)).steps.assembled).toBe(true);
  await page.tap('[data-bet="no"]');
  await expect(page.locator('#step-conclusion')).toBeVisible();
  await page.tap('#step-next');
}

async function playRayleigh(page) {
  await page.tap('[data-bet="no"]');
  await page.tap('#step-next');
}

async function playTo(page, id) {
  const plays = [playPaschen, playLummerPringsheim, playRubensKurlbaum, playRayleigh];
  for (let i = 0; i < ORDER.indexOf(id); i += 1) {
    await expect.poll(() => stepId(page)).toBe(ORDER[i]);
    await plays[i](page);
  }
  await expect.poll(() => stepId(page)).toBe(id);
}

async function expectNoStepChrome(page) {
  await expect(page.locator('.chapter-card')).toHaveCount(0);
  await expect(page.locator('#notebook-open')).toBeHidden();
}

test('five steps in order, each with its own result', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = readTexts((await page.evaluate(() => document.documentElement.lang)).slice(0, 2));
  const countText = (n) => texts['ch01.step.count'].replace('{n}', n).replace('{total}', ORDER.length);

  await expect.poll(() => stepId(page)).toBe('paschen');
  await expect(page.locator('#step-count')).toHaveText(countText(1));
  await playPaschen(page);

  await expect.poll(() => stepId(page)).toBe('lummerPringsheim');
  await expect(page.locator('#step-count')).toHaveText(countText(2));
  await playLummerPringsheim(page);

  await expect.poll(() => stepId(page)).toBe('rubensKurlbaum');
  await expect(page.locator('#step-count')).toHaveText(countText(3));
  await playRubensKurlbaum(page);

  await expect.poll(() => stepId(page)).toBe('rayleigh');
  await expect(page.locator('#step-count')).toHaveText(countText(4));
  await page.tap('[data-bet="no"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch01.step.bet.right']);
  await expect(page.locator('.step-series')).toHaveCount(2);
  await expect(page.locator('.chapter-stamp')).toHaveCount(2);
  await expect(page.locator('#step-today-text')).toBeHidden();
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('planck');
  await expect(page.locator('#step-count')).toHaveText(countText(5));
  await page.tap('[data-bet="yes"]');
  await expect(page.locator('#steps .chart')).toHaveCount(3);
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch01.step.bet.right']);
  await expect(page.locator('#step-reason')).toBeVisible();
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('nothing reveals the outcome before the bet', async ({ page }) => {
  await startSteps(page);
  await expect.poll(() => stepId(page)).toBe('paschen');
  await expect(page.locator('#steps .curve-hypothesis').first()).toBeAttached();
  await expect(page.locator('#steps .chart-point')).toHaveCount(0);
  await expectNoStepChrome(page);

  await playTo(page, 'rayleigh');
  await expect(page.locator('#steps .curve-hypothesis')).toHaveCount(0);
  await expect(page.locator('#steps .chart-point').first()).toBeAttached();
  await expectNoStepChrome(page);

  await playRayleigh(page);
  await expect.poll(() => stepId(page)).toBe('planck');
  await expect(page.locator('#steps .curve-hypothesis')).toHaveCount(0);
  await expect(page.locator('#steps .chart-point').first()).toBeAttached();
  await expectNoStepChrome(page);
});

test('notebook pages unlock only at the step that earns them', async ({ page }) => {
  await startSteps(page);
  const found = async () => (await screen(page)).notebook.found;

  await playTo(page, 'rubensKurlbaum');
  expect(await found()).not.toContain(WIEN_PAGE);
  await playRubensKurlbaum(page);
  expect(await found()).toContain(WIEN_PAGE);

  await playRayleigh(page);
  await expect.poll(() => stepId(page)).toBe('planck');
  for (const id of LATE_PAGES) expect(await found()).not.toContain(id);
  await page.tap('[data-bet="yes"]');
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  for (const id of LATE_PAGES) expect(await found()).toContain(id);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'rayleigh');
  await page.reload();
  await waitForGame(page);
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('rayleigh');
});

test('a step screen is accessible', async ({ page }) => {
  await startSteps(page);
  await expect.poll(() => stepId(page)).toBe('paschen');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);

  await playTo(page, 'planck');
  await page.tap('[data-bet="yes"]');
  await expect(page.locator('#step-reason')).toBeVisible();
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
});
