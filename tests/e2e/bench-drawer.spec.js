import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function reachBench(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
}

test('bench drawer: tapping an empty source place announces the instrument that fits', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const cavityName = await page
    .locator('[data-instrument="cavity"] .bench-tool-name')
    .textContent();
  await page.tap('[data-slot="source"]');
  await expect(page.locator('#bench-status')).toContainText(cavityName);
  expectNoConsoleErrors(errors);
});

test('bench drawer: a mounted instrument keeps its place and the bench does not move', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const actionBefore = await page.locator('#chapter-action').boundingBox();
  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');

  await expect(page.locator('.bench-tool-gap')).toHaveCount(0);
  await expect(page.locator('[data-instrument="cavity"].mounted')).toBeVisible();
  const actionAfter = await page.locator('#chapter-action').boundingBox();
  expect(Math.abs(actionAfter.y - actionBefore.y)).toBeLessThanOrEqual(1);

  const sourceHeight = (await page.locator('[data-slot="source"]').boundingBox()).height;
  const detectorHeight = (await page.locator('[data-slot="detector"]').boundingBox()).height;
  expect(Math.abs(sourceHeight - detectorHeight)).toBeLessThanOrEqual(1);
  expectNoConsoleErrors(errors);
});

test('bench drawer: tapping a mounted instrument takes it off the bench', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="cavity"]');

  const state = await screen(page);
  expect(state.bench.slots.source).toBeFalsy();
  await expect(page.locator('[data-instrument="cavity"]')).not.toHaveClass(/mounted/);
  expectNoConsoleErrors(errors);
});

test('bench drawer: the first-tap hint is visible under reduced motion', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-slot="source"]');
  const cavity = page.locator('[data-instrument="cavity"]');
  await expect(cavity).toHaveClass(/hint/);
  const style = await cavity.evaluate((node) => {
    const computed = getComputedStyle(node);
    return { top: computed.borderTopStyle, width: computed.borderTopWidth };
  });
  expect(style).toEqual({ top: 'solid', width: '3px' });
  expectNoConsoleErrors(errors);
});
