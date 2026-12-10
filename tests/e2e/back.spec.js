import { test, expect } from '@playwright/test';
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
  await expectStage(page, 'predict');

  await page.goBack();
  await expectStage(page, 'hypotheses');
  await page.goBack();
  await expectStage(page, 'read');
  await page.goBack();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  await expect(page.locator('#app')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('Back on the shell leaves the page on the game', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await expect(page.locator('#app')).toBeVisible();

  await page.goBack();
  await expect(page.locator('#app')).toBeVisible();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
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
