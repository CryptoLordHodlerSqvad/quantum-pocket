import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { advance } from './helpers/explore.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { assembleBench, openChapterFromHome, predictWith } from './helpers/ch03.js';

const ORDER = ['thomson', 'reflection', 'geiger', 'rutherford', 'laws'];
const LAW_VALUES = [2.1e-5, 4.2e-5, 8.4e-5];
const FOIL_PAGES = ['ch03/platinum', 'ch03/surprising'];

function readTexts(lang) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch03.${lang}`) };
}

async function readTextsForPage(page) {
  const lang = (await page.evaluate(() => document.documentElement.lang)).slice(0, 2);
  return readTexts(lang);
}

function explorerText(texts, key) {
  const value = texts[key];
  const text = typeof value === 'string' ? value : value.explorer;
  return text.replaceAll('*', '');
}

async function stepId(page) {
  return (await screen(page)).steps.id;
}

async function startSteps(page) {
  await openChapterFromHome(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function playThomson(page) {
  await page.tap('#step-next');
}

async function playReflection(page) {
  await page.tap('[data-bet="no"]');
  await page.tap('#step-next');
}

async function playGeiger(page) {
  await page.tap('#step-next');
}

async function playRutherford(page) {
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await predictWith(page, 'explorer', 'back');
  await expectStage(page, 'nature');
  await advance(page, 60000);
  await expectStage(page, 'verdict');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

const PLAYS = {
  thomson: playThomson,
  reflection: playReflection,
  geiger: playGeiger,
  rutherford: playRutherford,
};

async function playTo(page, id) {
  for (const step of ORDER.slice(0, ORDER.indexOf(id))) {
    await expect.poll(() => stepId(page)).toBe(step);
    await PLAYS[step](page);
  }
  await expect.poll(() => stepId(page)).toBe(id);
}

test('five steps in order', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expect.poll(() => stepId(page)).toBe('thomson');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch03.step.thomson.argument'));
  await expect(page.locator('[data-bet]')).toHaveCount(0);
  await playThomson(page);

  await expect.poll(() => stepId(page)).toBe('reflection');
  await expect(page.locator('#step-count')).toContainText('5');
  await page.tap('[data-bet="no"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch03.step.bet.right']);
  await expect(page.locator('#step-conclusion')).toHaveText(explorerText(texts, 'ch03.step.reflection.fails'));
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('geiger');
  await expect(page.locator('#step-count')).toContainText('5');
  await expect(page.locator('#step-argument')).toBeVisible();
  await expect(page.locator('[data-bet]')).toHaveCount(0);
  await playGeiger(page);

  await expect.poll(() => stepId(page)).toBe('rutherford');
  await expect(page.locator('#step-count')).toContainText('5');
  await playRutherford(page);

  await expect.poll(() => stepId(page)).toBe('laws');
  await expect(page.locator('#step-count')).toContainText('5');
  for (const value of LAW_VALUES) {
    await page.tap(`[data-value="${String(value)}"]`);
  }
  await expect(page.locator('#step-conclusion')).toHaveText(texts['ch03.step.laws.holds']);
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expect(page.locator('#step-next')).toHaveText(texts['action.explore']);
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('the chart is drawn and nothing is revealed before the bet', async ({ page }) => {
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expect.poll(() => stepId(page)).toBe('thomson');
  await playThomson(page);

  await expect.poll(() => stepId(page)).toBe('reflection');
  await expect(page.locator('#steps .chart')).toHaveCount(1);
  await expect(page.locator('#steps .chart .curve-hypothesis').first()).toBeAttached();
  await expect(page.locator('#steps .step-point')).toHaveCount(0);
  await expect(page.locator('#steps .legend-hypothesis')).toHaveText(texts['ch03.step.curve.thomson']);
  await expect(page.locator('#step-ask')).toHaveText(texts['ch03.step.reflection.ask']);
  await expect(page.locator('.chapter-card')).toHaveCount(0);

  await page.tap('[data-bet="no"]');
  await expect(page.locator('#steps .step-point').first()).toBeAttached();
});

test('notebook pages unlock at their steps', async ({ page }) => {
  await startSteps(page);
  const found = async () => (await screen(page)).notebook.found;

  await expect.poll(() => stepId(page)).toBe('thomson');
  await playThomson(page);

  await expect.poll(() => stepId(page)).toBe('reflection');
  for (const id of FOIL_PAGES) expect(await found()).not.toContain(id);
  await page.tap('[data-bet="no"]');
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('geiger');
  for (const id of FOIL_PAGES) expect(await found()).toContain(id);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'geiger');
  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('geiger');
});

test('a step screen is accessible at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startSteps(page);
  await expect.poll(() => stepId(page)).toBe('thomson');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await playThomson(page);
  await expect.poll(() => stepId(page)).toBe('reflection');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
