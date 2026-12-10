import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import {
  expectNoConsoleErrors,
  trackConsoleErrors,
} from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function openChapter(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
}

test('Back walks through the chapter stages before leaving it', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);

  await page.goBack();
  await expectStage(page, 'bench');
  await page.goBack();
  await expectStage(page, 'hypotheses');
  await page.goBack();
  await expectStage(page, 'read');
  await page.goBack();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  await expect(page.locator('#app')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('Forward into the chapter reopens it at the entry stage', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);

  await page.locator('.chapter-bar > button:last-child').tap();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  await page.goForward();
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.goForward();
  await expectStage(page, 'hypotheses');
  expectNoConsoleErrors(errors);
});

test('Back closes the depth panel first; a choice consumes its entry', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.tap('#depth-label');
  await expect(page.locator('#depth-panel')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#depth-panel')).toBeHidden();
  await expectStage(page, 'hypotheses');

  await page.tap('#depth-label');
  await page.tap('[data-depth="explorer"]');
  await expect(page.locator('#depth-panel')).toBeHidden();
  await page.goBack();
  await expectStage(page, 'read');
  expectNoConsoleErrors(errors);
});

test('Back during the measurement stops the run; a resumed chapter keeps its stage', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('.chapter-choice[data-choice="flat"]');
  await expectStage(page, 'nature');

  await page.evaluate(() => window.__game.advanceTime(1500));
  await page.goBack();
  await expectStage(page, 'predict');

  await page.evaluate(() => window.__game.advanceTime(20000));
  const after = await screen(page);
  expect(after.stage).toBe('predict');
  expect(after.verdict).toBeNull();
  expectNoConsoleErrors(errors);
});
