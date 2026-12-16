import { expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { assembleInterferometerBench, openChapter11, playFromPrediction } from './ch11.js';
import { expectNoAxeViolations } from './a11y.js';
import { expectTargetsAtLeast } from './page-checks.js';
import { screen, expectStage } from './game.js';

export const ORDER = ['taylor', 'hbt', 'cascade', 'orsay', 'fringes', 'bench', 'duality'];
export const BETS = {
  taylor: { bet: 'yes', points: 24 },
  hbt: { bet: 'no', points: 10 },
  orsay: { bet: 'no', points: 10 },
  fringes: { bet: 'yes', points: 24 },
};
export const TODAY = ['taylor', 'hbt', 'orsay', 'duality'];
export const OUTCOME_KEYS = [
  'ch11.wonder',
  'ch11.then.woottersZurek',
  'ch11.step.taylor.holds',
  'ch11.step.hbt.fails',
  'ch11.step.orsay.fails',
  'ch11.step.fringes.holds',
  'ch11.step.cascade.argument',
  'ch11.step.duality.argument',
];

export function readTexts(lang) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch11.${lang}`) };
}

export async function readTextsForPage(page) {
  const lang = (await page.evaluate(() => document.documentElement.lang)).slice(0, 2);
  return readTexts(lang);
}

export function explorerText(texts, key) {
  const value = texts[key];
  const text = typeof value === 'string' ? value : value.explorer;
  return text.replaceAll('*', '');
}

export function hasNoPlaceholder(text) {
  return !/\{[^}]*\}/.test(text);
}

export async function stepId(page) {
  return (await screen(page)).steps.id;
}

export async function startSteps(page) {
  await openChapter11(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

export async function expectFitsWidth(page) {
  const fits = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
  expect(fits).toBe(true);
}

export async function expectFitScreen(page) {
  await expectFitsWidth(page);
  await expectTargetsAtLeast(page);
  await expectNoAxeViolations(page);
}

export async function expectSevenSteps(page) {
  await expect(page.locator('#step-count')).toContainText('7');
}

export async function expectBetAsk(page, texts, id) {
  await expect.poll(() => stepId(page)).toBe(id);
  await expectSevenSteps(page);
  await expect(page.locator('#step-ask')).toHaveText(explorerText(texts, `ch11.step.${id}.ask`));
  await expect(page.locator('#steps .chart')).toHaveCount(1);
  await expect(page.locator('#steps .chart .curve-hypothesis')).toHaveCount(1);
  await expect(page.locator('#steps .step-point')).toHaveCount(0);
}

export async function expectCascade(page, texts) {
  await expect.poll(() => stepId(page)).toBe('cascade');
  await expectSevenSteps(page);
  await expect(page.locator('#step-argument')).toHaveText(explorerText(texts, 'ch11.step.cascade.argument'));
  await expect(page.locator('[data-bet]')).toHaveCount(0);
  await expect(page.locator('.chapter-card')).toHaveCount(0);
}

export async function playBet(page, texts, id) {
  const { bet, points } = BETS[id];
  await expectBetAsk(page, texts, id);
  await page.tap(`[data-bet="${bet}"]`);
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch11.step.bet.right']);
  await expect.poll(() => page.locator('#steps .step-point').count(), { timeout: 30000 }).toBe(points);
  await expect(page.locator('#step-conclusion')).not.toBeEmpty();
  if (TODAY.includes(id)) {
    await page.tap('#step-today');
    await expect(page.locator('#step-today-text')).toBeVisible();
    await expect(page.locator('#step-today-text')).not.toBeEmpty();
  }
  await page.tap('#step-next');
}

export async function playBench(page, texts) {
  await expect(page.locator('#step-go')).toHaveText(texts['ch11.step.bench.go']);
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleInterferometerBench(page);
  await page.tap('#chapter-action');
  await playFromPrediction(page, 'explorer', 'shrinks');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

export async function playTo(page, id) {
  const texts = await readTextsForPage(page);
  for (const step of ORDER.slice(0, ORDER.indexOf(id))) {
    await expect.poll(() => stepId(page)).toBe(step);
    if (step === 'bench') await playBench(page, texts);
    else if (BETS[step]) await playBet(page, texts, step);
    else await page.tap('#step-next');
  }
  await expect.poll(() => stepId(page)).toBe(id);
}

export async function expectNoOutcome(page, texts, skip = null) {
  const shown = await page.locator('#steps').textContent();
  for (const key of OUTCOME_KEYS) {
    if (key === skip) continue;
    const text = explorerText(texts, key);
    if (hasNoPlaceholder(text)) expect(shown).not.toContain(text);
  }
}
