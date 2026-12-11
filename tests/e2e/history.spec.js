import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

function chapterTexts(lang) {
  const url = new URL(`../../i18n/ch01.${lang}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

test('history shows the prediction, the open problem and the next question', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  const lang = await page.evaluate(() => document.documentElement.lang);
  const texts = chapterTexts(lang);

  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice="line"]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');

  await expect(page.locator('#chapter-your-prediction')).toContainText(texts['ch01.choice.line']);
  await expect(page.locator('.chapter-then-item')).toHaveCount(2);
  await expect(page.locator('#chapter-next')).toHaveText(texts['ch01.nextQuestion']);
  await expect(page.locator('#chapter-forward')).toBeDisabled();
  await expect(page.locator('.chapter-history')).toHaveCount(3);
  await expect(page.locator('.chapter-anecdote')).toHaveCount(0);
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});

test('history: the prediction survives a reload', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');

  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice="line"]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');

  await page.reload();
  await page.tap('#chapter-entry');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expect(page.locator('#chapter-your-prediction')).toBeVisible();
  expectNoConsoleErrors(errors);
});
