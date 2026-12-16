import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectTargetsAtLeast } from './helpers/page-checks.js';
import { openChapter, playHypothesisRight } from './helpers/matrix.js';
import { screen, expectStage } from './helpers/game.js';

const ch03 = JSON.parse(readFileSync(new URL('../../data/chapters/ch03.json', import.meta.url), 'utf8'));

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function readUi(page) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  return JSON.parse(readFileSync(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));
}

async function failWien(page) {
  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice="flat"]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  expect((await screen(page)).verdict.holds).toBe(false);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

function thumbPoints(page, id) {
  return page.locator(`.chapter-card[data-hypothesis="${id}"] .chart-thumb .chart-point`);
}

async function openHypotheses(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

test('a refuted card keeps its points and its button asks for a retest', async ({ page }) => {
  await openHypotheses(page);
  const ui = await readUi(page);
  await failWien(page);

  const state = await screen(page);
  await expect(page.locator('.chapter-card[data-hypothesis="wien"] .chapter-tested')).toHaveText(
    ui['chapter.tested'],
  );
  await expect(page.locator('.chapter-card[data-hypothesis="wien"] button:not(.term)')).toHaveText(ui['action.testAgain']);
  await expect(page.locator('.chapter-card[data-hypothesis="planck"] button:not(.term)')).toHaveText(ui['action.test']);
  await expect(thumbPoints(page, 'wien')).toHaveCount(state.total);
  await expect(thumbPoints(page, 'planck')).toHaveCount(0);
  await expect(page.locator('#chapter-step')).toContainText(ui['chapter.step2']);
});

test('testing a refuted hypothesis again opens the aid ladder, not the bench', async ({ page }) => {
  await openHypotheses(page);
  await failWien(page);
  const total = (await screen(page)).total;

  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  const stages = [];
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(200);
    stages.push((await screen(page)).stage);
  }
  expect(stages.every((stage) => stage === 'hypotheses')).toBe(true);

  const state = await screen(page);
  expect(state.tried).toEqual(['wien', 'wien']);
  expect(state.aid.level).toBe(2);
  await expect(page.locator('#aid-ask')).toBeVisible();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('chapter-aid-line');
  await expect(thumbPoints(page, 'wien')).toHaveCount(total);

  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  expect((await screen(page)).aid.level).toBe(3);
  await expect(page.locator('#aid-show')).toBeVisible();
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
});

test('a refuted card keeps its points after a reload', async ({ page }) => {
  await openHypotheses(page);
  const ui = await readUi(page);
  await failWien(page);

  await page.reload();
  await page.waitForFunction(() => window.__game);
  await page.tap('#chapter-entry');
  await expectStage(page, 'hypotheses');
  const state = await screen(page);
  await expect(thumbPoints(page, 'wien')).toHaveCount(state.total);
  await expect(page.locator('.chapter-card[data-hypothesis="wien"] .chapter-tested')).toBeVisible();
  await expect(page.locator('#chapter-step')).toContainText(ui['chapter.step2']);
});

test('a refuted ch03 card shows its points and retests to the aid ladder', async ({ page }) => {
  await openChapter(page, ch03);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  expect(await playHypothesisRight(page, ch03, 'explorer', 'thomson')).toBe(false);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await expect.poll(() => thumbPoints(page, 'thomson').count()).toBeGreaterThan(0);
  await expect(thumbPoints(page, 'rutherford')).toHaveCount(0);

  await page.tap('.chapter-card[data-hypothesis="thomson"] button:not(.term)');
  await expectStage(page, 'hypotheses');
  expect((await screen(page)).aid.level).toBe(2);
});
