import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { advance } from './explore.js';
import { expectStage, screen, waitForGame } from './game.js';

export const HABICHT_PAGE = 'ch02/habicht';
export const GAS_PAGE = 'ch02/gas';

export async function readTexts(page) {
  const lang = (await page.evaluate(() => document.documentElement.lang)).slice(0, 2);
  const read = (name) => JSON.parse(readFileSync(new URL(`../../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch02.${lang}`) };
}

export function explorerText(texts, key) {
  const value = texts[key];
  return typeof value === 'string' ? value : value.explorer;
}

// Texts with a {placeholder} depend on the run, so only their visibility is checked.
// The game strips the *term* markers before drawing, so they are removed from the expected text too.
export async function expectCopy(locator, value, { contains = false } = {}) {
  const plain = value.replace(/\*([^*]+)\*/g, '$1');
  if (value.includes('{')) await expect(locator).toBeVisible();
  else if (contains) await expect(locator).toContainText(plain);
  else await expect(locator).toHaveText(plain);
}

async function stepId(page) {
  return (await screen(page)).steps.id;
}

export async function enter(page, id) {
  await expect.poll(() => stepId(page)).toBe(id);
  await expect(page.locator('#step-count')).toContainText('9');
}

export async function openChapterFromHome(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch02')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch02');
}

export async function startSteps(page) {
  await openChapterFromHome(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

export async function assembleLithiumBench(page) {
  await page.tap('[data-instrument="mercury-lamp"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="lithium"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="collector"]');
  await page.tap('[data-slot="detector"]');
  expect((await screen(page)).bench.ready).toBe(true);
}

export async function playScene(page) {
  await page.tap('#step-next');
}

export function playBet(bet) {
  return async (page) => {
    await page.tap(`[data-bet="${bet}"]`);
    await page.tap('#step-next');
  };
}

export async function playBench(page) {
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  await assembleLithiumBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await page.tap('[data-choice="none"]');
  await expectStage(page, 'nature');
  await advance(page, 4600);
  await advance(page, 2900);
  await advance(page, 1000);
  await expectStage(page, 'verdict');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

export const PLAYS = {
  hertz: playScene,
  hallwachs: playScene,
  lenard: playBet('no'),
  einstein: playScene,
  ladenburg: playBet('yes'),
  ioffe: playBet('yes'),
  bench: playBench,
  millikan: playBet('unknown'),
};

const ORDER = Object.keys(PLAYS);

export async function playTo(page, id) {
  for (const step of ORDER.slice(0, ORDER.indexOf(id))) {
    await enter(page, step);
    await PLAYS[step](page);
  }
  await enter(page, id);
}

export async function expectQuestionChart(page, texts, law) {
  const chart = page.locator('#steps .chart-photo');
  await expect(chart).toHaveCount(1);
  await expect(chart.locator('.curve-hypothesis')).toHaveCount(1);
  await expect(page.locator('#steps .step-point')).toHaveCount(0);
  await expect(page.locator('#steps .legend-hypothesis')).toHaveText(texts[`ch02.step.curve.${law}`]);
  await expect(page.locator('.chapter-card')).toHaveCount(0);
  return chart;
}
