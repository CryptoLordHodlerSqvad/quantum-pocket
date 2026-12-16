import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function openChapter(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

async function reachVerdict(page) {
  await openChapter(page);
  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
}

test('Back closes the notebook and keeps the verdict', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachVerdict(page);

  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#notebook-panel')).toBeHidden();
  const after = await screen(page);
  expect(after.stage).toBe('verdict');
  expect(after.verdict.holds).toBe(false);
  await expect(page.locator('#chapter-action')).toBeVisible();

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  expectNoConsoleErrors(errors);
});

test('Back closes the depth panel and keeps the verdict', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachVerdict(page);

  await page.tap('#depth-label');
  await expect(page.locator('#depth-panel')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#depth-panel')).toBeHidden();
  const after = await screen(page);
  expect(after.stage).toBe('verdict');
  expect(after.verdict.holds).toBe(false);
  await expect(page.locator('#chapter-action')).toBeVisible();
  expectNoConsoleErrors(errors);
});
