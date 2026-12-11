import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function openChapter(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
}

async function testHypothesis(page, id) {
  await page.tap(`.chapter-card[data-hypothesis="${id}"] button`);
  await expectStage(page, 'bench');
  await assembleBench(page);
}

async function pickChoice(page, id) {
  await page.tap(`[data-choice="${id}"]`);
  await expectStage(page, 'nature');
}

async function failWien(page) {
  await testHypothesis(page, 'wien');
  await pickChoice(page, 'flat');
  await advance(page, 20000);
  expect((await screen(page)).verdict.holds).toBe(false);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function readUi(page) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  return JSON.parse(readFileSync(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));
}

test('aid ladder: a line, Rubens, then Show me, and the right hypothesis still wins', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  expect((await screen(page)).aid).toEqual({ level: 0, asked: false, shown: false });
  await expect(page.locator('#chapter-aid-line')).toBeVisible();
  const levelZeroLine = await page.locator('#chapter-aid-line').textContent();
  await expect(page.locator('#aid-ask')).toHaveCount(0);

  await failWien(page);
  expect((await screen(page)).aid.level).toBe(1);
  await expect(page.locator('#chapter-aid-line')).toBeVisible();
  const levelOneLine = await page.locator('#chapter-aid-line').textContent();
  expect(levelOneLine).not.toBe('');
  expect(levelOneLine).not.toBe(levelZeroLine);
  await expect(page.locator('#aid-ask')).toHaveCount(0);
  await expect(page.locator('.chapter-card[data-hypothesis="wien"]')).toHaveClass(/discarded/);

  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.ready).toBe(true);
  await assembleBench(page);
  await pickChoice(page, 'flat');
  await advance(page, 20000);
  expect((await screen(page)).verdict.holds).toBe(false);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  expect((await screen(page)).aid.level).toBe(2);
  await expect(page.locator('#aid-ask')).toBeVisible();
  await expect(page.locator('#aid-ask')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#aid-quote')).toBeHidden();
  await page.tap('#aid-ask');
  await expect(page.locator('#aid-ask')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#aid-quote')).toBeVisible();
  expect((await screen(page)).aid.asked).toBe(true);
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);

  await failWien(page);
  expect((await screen(page)).aid.level).toBe(3);
  await expect(page.locator('#aid-show')).toBeVisible();
  await expect(page.locator('.chapter-card .chart-thumb .chart-point')).toHaveCount(0);
  await page.tap('#aid-show');
  expect((await screen(page)).aid.shown).toBe(true);
  await expect(page.locator('#aid-shown')).toBeVisible();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('aid-shown');
  await expect(page.locator('#aid-show')).toHaveCount(0);
  const total = (await screen(page)).total;
  for (const thumb of await page.locator('.chapter-card .chart-thumb').all()) {
    await expect(thumb.locator('.chart-point')).toHaveCount(total);
  }
  for (const card of await page.locator('.chapter-card').all()) {
    const classes = (await card.getAttribute('class')).split(/\s+/);
    expect(classes.every((name) => ['chapter-card', 'discarded'].includes(name))).toBe(true);
  }
  await expect(page.locator('.chapter-choice')).toHaveCount(0);
  await expectNoHorizontalScroll(page);

  await testHypothesis(page, 'planck');
  await pickChoice(page, 'line');
  await advance(page, 20000);
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  expectNoConsoleErrors(errors);
});

test('the aid level survives a reload', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await failWien(page);
  await failWien(page);

  await page.reload();
  await page.waitForFunction(() => window.__game);
  await page.tap('#chapter-entry');
  await expectStage(page, 'hypotheses');
  expect((await screen(page)).aid.level).toBe(2);
  await expect(page.locator('#aid-ask')).toBeVisible();
  expect((await screen(page)).aid.asked).toBe(false);
  expectNoConsoleErrors(errors);
});

test('a first-time player sees the usual line', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  const ui = await readUi(page);
  await expect(page.locator('#chapter-aid-line')).toHaveText(ui['chapter.choose']);
  expectNoConsoleErrors(errors);
});
