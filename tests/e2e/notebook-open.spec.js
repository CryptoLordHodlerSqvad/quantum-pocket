import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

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
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

test('opening shows the head and focuses the title', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openChapter(page);

  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.activeElement.id)).toBe('notebook-title');
  await expect(page.locator('#notebook-count')).toContainText('1');
  await expect(page.locator('#notebook-count')).toContainText('8');
  expect(await page.locator('#notebook-panel .notebook-list').evaluate((list) => list.scrollTop)).toBe(0);
  const silhouettes = page.locator('.notebook-silhouette');
  await expect(silhouettes).toHaveCount(7);
  for (const box of await silhouettes.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height))) {
    expect(box).toBeLessThanOrEqual(64);
  }
  expectNoConsoleErrors(errors);
});

test('a new page opens in view under the head', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openChapter(page);

  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#notebook-panel')).toBeHidden();

  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');

  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
  const head = await page.locator('.notebook-head').boundingBox();
  const panel = await page.locator('#notebook-panel').boundingBox();
  const bench = await page.locator('.notebook-page').nth(1).boundingBox();
  expect(head).not.toBeNull();
  expect(bench.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
  expect(bench.y).toBeLessThan(panel.y + panel.height);
  expectNoConsoleErrors(errors);
});

test('Close is in view on opening', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openChapter(page);

  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
  const close = await page.locator('#notebook-close').boundingBox();
  const viewport = page.viewportSize();
  expect(close.y).toBeGreaterThanOrEqual(0);
  expect(close.y + close.height).toBeLessThanOrEqual(viewport.height);
  await page.goBack();
  await expect(page.locator('#notebook-panel')).toBeHidden();

  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  const dot = await page.locator('.notebook-dot').boundingBox();
  expect(dot.width).toBeGreaterThanOrEqual(12);
  expectNoConsoleErrors(errors);
});
