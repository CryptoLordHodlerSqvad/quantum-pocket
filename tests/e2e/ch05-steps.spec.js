import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { assembleSilverBench, openChapter5, playFromPrediction } from './helpers/ch05.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';

const ORDER = ['proposal', 'november', 'february', 'reply'];
const OUTCOME_KEYS = ['ch05.wonder', 'ch05.hint.classical', 'ch05.hint.triplet', 'ch05.then.bohr'];

function readTexts(lang) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch05.${lang}`) };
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
  await openChapter5(page);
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
  await expect(page.locator('#step-count')).toContainText('4');
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, `ch05.step.${id}.argument`));
  await expect(page.locator('[data-bet]')).toHaveCount(0);
  await expect(page.locator('.chapter-card')).toHaveCount(0);
  await expect(page.locator('svg.chart-silver')).toHaveCount(0);
}

async function playFebruary(page) {
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleSilverBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await playFromPrediction(page, 'explorer', 'three');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function playTo(page, id) {
  for (const step of ORDER.slice(0, ORDER.indexOf(id))) {
    await expect.poll(() => stepId(page)).toBe(step);
    if (step === 'february') await playFebruary(page);
    else await page.tap('#step-next');
  }
  await expect.poll(() => stepId(page)).toBe(id);
}

async function expectNoOutcome(page, texts) {
  const shown = await page.locator('#steps').textContent();
  for (const key of OUTCOME_KEYS) {
    expect(shown).not.toContain(explorerText(texts, key));
  }
}

test('four steps in order', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expectSceneStep(page, texts, 'proposal');
  await page.tap('#step-next');

  await expectSceneStep(page, texts, 'november');
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('february');
  await expect(page.locator('#step-count')).toContainText('4');
  await expect(page.locator('#step-go')).toHaveText(texts['ch05.step.february.go']);
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleSilverBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');

  const choices = await page.locator('[data-choice]').evaluateAll((nodes) =>
    nodes.map((node) => node.dataset.choice),
  );
  expect(choices).toEqual(['band', 'two', 'three', 'unknown']);
  await expect(page.locator('[data-choice="three"] svg').first()).toBeAttached();

  await playFromPrediction(page, 'explorer', 'three');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await expect.poll(() => stepId(page)).toBe('reply');
  await expect(page.locator('#step-count')).toContainText('4');
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch05.step.reply.argument'));
  await expect(page.locator('#step-next')).toHaveText(texts['action.explore']);
  await page.tap('#step-next');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('nothing on the step screens names the outcome', async ({ page }) => {
  await startSteps(page);
  const texts = await readTextsForPage(page);

  await expect.poll(() => stepId(page)).toBe('proposal');
  await expectNoOutcome(page, texts);
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('november');
  await expectNoOutcome(page, texts);
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('february');
  await expectNoOutcome(page, texts);
});

test('a reload keeps the step', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'november');
  await page.reload();
  await waitForGame(page);
  if ((await page.locator('#main-action').count()) > 0) await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(() => stepId(page)).toBe('november');
});

test('the step screens fit a 360 px phone', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 360, height: 640 });
  await startSteps(page);

  for (const id of ['proposal', 'november']) {
    await expect.poll(() => stepId(page)).toBe(id);
    await expectFitsWidth(page);
    await expectTargetsAtLeast(page);
    await expectNoAxeViolations(page);
    await page.tap('#step-next');
  }

  await playFebruary(page);
  await expect.poll(() => stepId(page)).toBe('reply');
  await expectFitsWidth(page);
  await expectTargetsAtLeast(page);
  await expectNoAxeViolations(page);
});

test('the proposal screen fits a 390 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await startSteps(page);

  await expect.poll(() => stepId(page)).toBe('proposal');
  await expectFitsWidth(page);
});
