import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { assembleDiffractionBench, openChapter7, playFromPrediction } from './helpers/ch07.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';

const ORDER = ['shells', 'accident', 'april', 'oxford', 'january', 'bench', 'physRev'];
const SCENES = ['shells', 'accident', 'april', 'oxford'];
const OUTCOME_KEYS = ['ch07.wonder', 'ch07.then.debroglie', 'ch07.hint.transparent', 'ch07.step.january.holds'];

function readTexts(lang) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch07.${lang}`) };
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

function hasNoPlaceholder(text) {
  return !/\{[^}]*\}/.test(text);
}

async function stepId(page) {
  return (await screen(page)).steps.id;
}

async function startSteps(page) {
  await openChapter7(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function expectFitsWidth(page) {
  const fits = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
  expect(fits).toBe(true);
}

async function expectSceneStep(page, texts, id) {
  await expect.poll(() => stepId(page)).toBe(id);
  await expect(page.locator('#step-count')).toContainText('7');
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, `ch07.step.${id}.argument`));
  await expect(page.locator('[data-bet]')).toHaveCount(0);
  await expect(page.locator('.chapter-card')).toHaveCount(0);
}

async function expectJanuaryAsk(page) {
  await expect.poll(() => stepId(page)).toBe('january');
  await expect(page.locator('#step-count')).toContainText('7');
  await expect(page.locator('#step-ask')).toBeVisible();
  await expect(page.locator('#steps .chart')).toHaveCount(1);
  await expect(page.locator('#steps .chart .curve-hypothesis')).toHaveCount(1);
  await expect(page.locator('#steps .step-point')).toHaveCount(0);
}

async function playJanuary(page, texts) {
  await expectJanuaryAsk(page);
  await page.tap('[data-bet="no"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch07.step.bet.right']);
  await expect.poll(() => page.locator('#steps .step-point').count()).toBe(24);
  await expect(page.locator('#step-conclusion')).not.toBeEmpty();
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expect(page.locator('#step-today-text')).not.toBeEmpty();
  await page.tap('#step-next');
}

async function playBench(page, texts) {
  await expect(page.locator('#step-go')).toHaveText(texts['ch07.step.bench.go']);
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleDiffractionBench(page);
  await page.tap('#chapter-action');
  await playFromPrediction(page, 'explorer', 'moves');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function playTo(page, id) {
  const texts = await readTextsForPage(page);
  for (const step of ORDER.slice(0, ORDER.indexOf(id))) {
    await expect.poll(() => stepId(page)).toBe(step);
    if (step === 'january') await playJanuary(page, texts);
    else if (step === 'bench') await playBench(page, texts);
    else await page.tap('#step-next');
  }
  await expect.poll(() => stepId(page)).toBe(id);
}

async function expectNoOutcome(page, texts) {
  const shown = await page.locator('#steps').textContent();
  for (const key of OUTCOME_KEYS) {
    const text = explorerText(texts, key);
    if (hasNoPlaceholder(text)) expect(shown).not.toContain(text);
  }
}

test('seven steps in order', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTextsForPage(page);

  for (const id of SCENES) {
    await expectSceneStep(page, texts, id);
    await page.tap('#step-next');
  }

  await playJanuary(page, texts);
  await playBench(page, texts);

  await expectSceneStep(page, texts, 'physRev');
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch07.step.physRev.argument'));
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

  for (const id of SCENES) {
    await expectSceneStep(page, texts, id);
    await expectNoOutcome(page, texts);
    await page.tap('#step-next');
  }

  await expectJanuaryAsk(page);
  await expectNoOutcome(page, texts);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'april');
  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('april');
});

test('the step screens fit a 360 px phone', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 360, height: 640 });
  await startSteps(page);

  for (const id of SCENES) {
    await expect.poll(() => stepId(page)).toBe(id);
    await expectFitsWidth(page);
    await expectTargetsAtLeast(page);
    await expectNoAxeViolations(page);
    await page.tap('#step-next');
  }

  await expectJanuaryAsk(page);
  await expectFitsWidth(page);
  await expectTargetsAtLeast(page);
  await expectNoAxeViolations(page);
});

test('the january screen fits a 390 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await startSteps(page);
  await playTo(page, 'january');

  await expectJanuaryAsk(page);
  await expectFitsWidth(page);
  const chart = await page.locator('#steps .chart').boundingBox();
  expect(chart.width).toBeLessThanOrEqual(page.viewportSize().width);
});
