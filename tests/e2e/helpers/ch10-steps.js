import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { expectNoAxeViolations } from './a11y.js';
import { expectTargetsAtLeast } from './page-checks.js';
import { assembleBellBench, openChapter10, playFromPrediction } from './ch10.js';
import { screen, expectStage } from './game.js';

const ORDER = ['epr', 'wuShaknov', 'bell', 'freedmanClauser', 'holtPipkin', 'repeats', 'bench', 'switches'];
const OUTCOME_KEYS = [
  'ch10.wonder',
  'ch10.then.quantum',
  'ch10.hint.local',
  'ch10.step.freedmanClauser.fails',
  'ch10.step.holtPipkin.holds',
  'ch10.step.repeats.fails',
];

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

export async function readTexts(page) {
  const lang = (await page.evaluate(() => document.documentElement.lang)).slice(0, 2);
  return { ...readJson(`../../../i18n/ui.${lang}.json`), ...readJson(`../../../i18n/ch10.${lang}.json`) };
}

function explorerText(texts, key) {
  const value = texts[key];
  const text = typeof value === 'string' ? value : value.explorer;
  return text.replaceAll('*', '');
}

function hasNoPlaceholder(text) {
  return !/\{[^}]*\}/.test(text);
}

async function expectShown(locator, texts, key) {
  const text = explorerText(texts, key);
  if (hasNoPlaceholder(text)) await expect(locator).toHaveText(text);
  else await expect(locator).not.toBeEmpty();
}

export async function stepId(page) {
  return (await screen(page)).steps.id;
}

export async function startSteps(page) {
  await openChapter10(page);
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

export async function expectPhoneFit(page) {
  await expectFitsWidth(page);
  await expectTargetsAtLeast(page);
  await expectNoAxeViolations(page);
}

export async function expectScene(page, texts, id) {
  await expect.poll(() => stepId(page)).toBe(id);
  await expect(page.locator('#step-count')).toContainText('8');
  await expectShown(page.locator('#step-argument'), texts, `ch10.step.${id}.argument`);
  await expect(page.locator('[data-bet]')).toHaveCount(0);
  await expect(page.locator('.chapter-card')).toHaveCount(0);
}

export async function expectFreedmanAsk(page, texts) {
  await expect.poll(() => stepId(page)).toBe('freedmanClauser');
  await expect(page.locator('#step-count')).toContainText('8');
  await expectShown(page.locator('#step-ask'), texts, 'ch10.step.freedmanClauser.ask');
  await expect(page.locator('#steps .chart')).toHaveCount(1);
  await expect(page.locator('#steps .chart .curve-hypothesis')).toHaveCount(1);
  await expect(page.locator('#steps .step-point')).toHaveCount(0);
}

export async function betFreedman(page, texts) {
  await page.tap('[data-bet="no"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch10.step.bet.right']);
  await expect.poll(() => page.locator('#steps .step-point').count()).toBe(5);
  await expect(page.locator('#step-conclusion')).not.toBeEmpty();
}

export async function playFreedman(page, texts) {
  await expectFreedmanAsk(page, texts);
  await betFreedman(page, texts);
  await page.tap('#step-today');
  await expect(page.locator('#step-today-text')).toBeVisible();
  await expect(page.locator('#step-today-text')).not.toBeEmpty();
  await page.tap('#step-next');
}

export async function expectHoltAsk(page, texts) {
  await expect.poll(() => stepId(page)).toBe('holtPipkin');
  await expect(page.locator('#step-count')).toContainText('8');
  await expectShown(page.locator('#step-ask'), texts, 'ch10.step.holtPipkin.ask');
  await expect(page.locator('#steps .chart')).toHaveCount(0);
  await expect(page.locator('#step-paper')).toHaveCount(0);
}

export async function betHolt(page, texts) {
  await page.tap('[data-bet="yes"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch10.step.bet.right']);
  await expect(page.locator('#step-paper')).toHaveText(texts['steps.paper']);
  await expect(page.locator('#step-reported')).not.toBeEmpty();
  await expect(page.locator('#step-conclusion')).not.toBeEmpty();
}

export async function playHolt(page, texts) {
  await expectHoltAsk(page, texts);
  await betHolt(page, texts);
  await page.tap('#step-next');
}

export async function playRepeats(page, texts) {
  await expect.poll(() => stepId(page)).toBe('repeats');
  await page.tap('[data-bet="yes"]');
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch10.step.bet.wrong']);
  await expect(page.locator('#step-paper')).toHaveText(texts['steps.paper']);
  await page.tap('#step-next');
}

export async function playBench(page, texts) {
  await expect(page.locator('#step-go')).toHaveText(texts['ch10.step.bench.go']);
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleBellBench(page);
  await page.tap('#chapter-action');
  await playFromPrediction(page, 'explorer', 'above');
  await expectStage(page, 'verdict');
  expect((await screen(page)).verdict.holds).toBe(false);
  const local = readJson('../../../data/chapters/ch10.json').hypotheses.find((h) => h.id === 'local');
  const verdict = page.locator('.chapter-verdict-of');
  await expect(verdict).toContainText(local.person);
  await expect(verdict).not.toContainText('Bell');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

const PLAYS = {
  epr: (page) => page.tap('#step-next'),
  wuShaknov: (page) => page.tap('#step-next'),
  bell: (page) => page.tap('#step-next'),
  freedmanClauser: playFreedman,
  holtPipkin: playHolt,
  repeats: playRepeats,
  bench: playBench,
};

export async function playTo(page, id) {
  const texts = await readTexts(page);
  for (const step of ORDER.slice(0, ORDER.indexOf(id))) {
    await expect.poll(() => stepId(page)).toBe(step);
    await PLAYS[step](page, texts);
  }
  await expect.poll(() => stepId(page)).toBe(id);
}

export async function expectNoOutcome(page, texts) {
  const shown = await page.locator('#steps').textContent();
  for (const key of OUTCOME_KEYS) {
    const text = explorerText(texts, key);
    if (hasNoPlaceholder(text)) expect(shown).not.toContain(text);
  }
}
